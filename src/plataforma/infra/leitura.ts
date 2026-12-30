// Leitura dos dados da sessão (F3-T03, F7-T04, F7-T07, F9-T01, F9-T02, F11-T05; D-72, D-75): ouvir coleções/filtros
// (também só no cache, ou sabendo se o resultado está em dia com o servidor), ler versões históricas (`Versoes/{n}` ou
// `vigenteDesde <= em`), consultar com paginação/contagem e ler do cache. Sem rede, a leitura usa o cache; fora dele, falha
// com `rede.indisponivel`, e nunca devolve "não existe" ou vazio no lugar da falha (F14-T05, AF-31, AF-51).
import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocFromCache,
  getDocFromServer,
  getDocs,
  getDocsFromCache,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
  type Firestore,
  type Query,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';

import type { ErroApp } from '../dominio/erros';
import type { Alvo, Dados } from '../aplicacao/unidadeDeTrabalho';
import type { CaminhosDeLeitura } from '../tenancy/caminhos';
import { erroDoFirebase } from './firebase/erros';
import { dadosDoSnapshot } from './dadosProvisorios';
import { medirContagem, medirLeitura, medirOuvinte } from './firebase/medidorDeCusto';
import {
  casaFiltroDocumento,
  compararValores,
  montarRestricoesFirestore,
  ordenarComoConsulta,
  paginaDosDocumentos,
  type AoFalhar,
  type DocumentoLido,
  type FiltroDeLeitura,
  type OpcoesDeConsultaPaginada,
  type OrdemDaLeitura,
  type PaginaDeDocumentos,
} from './leituraConsultas';
import type { BancoEmMemoria } from './unidadeDeTrabalho/memoria';

export type { AoFalhar, DocumentoLido, FiltroDeLeitura, OpcoesDeConsultaPaginada, OrdemDaLeitura, PaginaDeDocumentos };

export interface Leitor {
  ouvirColecao(
    chave: string,
    ordem: OrdemDaLeitura | null,
    aoMudar: (documentos: readonly DocumentoLido[]) => void,
    aoFalhar: AoFalhar,
  ): () => void;
  ouvirColecaoComFiltros(
    chave: string,
    filtros: readonly FiltroDeLeitura[],
    ordem: OrdemDaLeitura | null,
    aoMudar: (documentos: readonly DocumentoLido[]) => void,
    aoFalhar: AoFalhar,
  ): () => void;
  /**
   * Ouve a coleção só no cache do aparelho, sem ir à rede (F11-T05, AF-06): na hora, as gravações do próprio aparelho
   * (também as pendentes, sem rede) e o que os outros listeners trazem do servidor para o cache.
   */
  ouvirColecaoNoCache(
    chave: string,
    aoMudar: (documentos: readonly DocumentoLido[]) => void,
    aoFalhar: AoFalhar,
  ): () => void;
  /**
   * Como `ouvirColecaoComFiltros`, dizendo também se o resultado já está em dia com o servidor (`sincronizado`), e não
   * só com o cache (F11-T05): um aviso a mais quando só isso muda.
   */
  ouvirFiltrosComSincronia(
    chave: string,
    filtros: readonly FiltroDeLeitura[],
    aoMudar: (documentos: readonly DocumentoLido[], sincronizado: boolean) => void,
    aoFalhar: AoFalhar,
  ): () => void;
  ouvirDocumento(alvo: Alvo, aoMudar: (dados: Dados | null) => void, aoFalhar: AoFalhar): () => void;
  /** O documento (ou versão `alvo.versao`) como está no cache do aparelho, sem ir à rede; fora do cache, `null`. */
  lerDoCache(alvo: Alvo): Promise<Dados | null>;
  /**
   * Lê do servidor (com fallback do cache se offline); suporta `alvo.versao` em `Versoes/{n}` (D-75). `null` só quando
   * o documento não existe; sem rede e fora do cache, falha com `rede.indisponivel`.
   */
  lerDocumento(alvo: Alvo): Promise<Dados | null>;
  /**
   * Lê só do servidor, sem o cache (F14-T03.b): sem rede, falha com `rede.indisponivel`. Para o que precisa estar em dia
   * antes de gravar, como o uso do plano de um cadastro com limite (plano §4.6, passo 5).
   */
  lerDoServidor(alvo: Alvo): Promise<Dados | null>;
  /**
   * Lê a versão vigente de uma entidade no instante `em` (`vigenteDesde <= em`), com fallback para `Versoes/1`
   * (caso de entidades migradas após vendas antigas) e, na falta, o documento atual.
   */
  lerVersaoVigente(alvo: Alvo, em: Date): Promise<Dados | null>;
  /** Consulta uma coleção com filtros, ordenação e limite opcionais (usada em `MovimentosEstoque`, F7-T07). */
  consultarColecao(
    chave: string,
    filtros: readonly FiltroDeLeitura[],
    ordem?: OrdemDaLeitura | null,
    limite?: number,
  ): Promise<readonly DocumentoLido[]>;
  /** Consulta paginada por cursor (`startAfter` no Firestore; `id` do último doc em memória). */
  consultarColecaoPaginada(chave: string, opcoes: OpcoesDeConsultaPaginada): Promise<PaginaDeDocumentos>;
  /**
   * Ouve a primeira página da consulta (sem cursor), com o mesmo cursor da seguinte (F14-T04.d, AF-50): depois do
   * 1º retrato, o servidor só cobra o que entra ou muda na página.
   */
  ouvirPagina(
    chave: string,
    opcoes: OpcoesDeConsultaPaginada,
    aoMudar: (pagina: PaginaDeDocumentos) => void,
    aoFalhar: AoFalhar,
  ): () => void;
  /** Contagem no servidor com `getCountFromServer` (1 leitura por consulta); sem rede, conta o que está no cache. */
  contarColecao(chave: string, filtros?: readonly FiltroDeLeitura[]): Promise<number>;
  /**
   * Os documentos da coleção que estão no cache do aparelho, sem ir à rede (F6-T02.e: as promoções ativas no registro
   * da venda offline). Sem cache, lista vazia.
   */
  lerColecaoDoCache(chave: string): Promise<readonly DocumentoLido[]>;
}

export type EstadoDaLeitura<T> =
  | { readonly situacao: 'carregando' }
  | { readonly situacao: 'pronto'; readonly valor: T }
  | { readonly situacao: 'erro'; readonly erro: ErroApp };

/** Liga um listener aos estados: começa em carregando, vai a pronto a cada mudança e a erro se falhar. */
export function ouvirComEstado<T>(
  ouvir: (aoMudar: (valor: T) => void, aoFalhar: AoFalhar) => () => void,
  aoMudar: (estado: EstadoDaLeitura<T>) => void,
): () => void {
  aoMudar({ situacao: 'carregando' });
  return ouvir(
    (valor) => aoMudar({ situacao: 'pronto', valor }),
    (erro) => aoMudar({ situacao: 'erro', erro }),
  );
}

const caminhoDoAlvo = (caminhos: CaminhosDeLeitura, alvo: Alvo): string =>
  alvo.versao !== undefined
    ? caminhos.versao(alvo.colecao, alvo.id, alvo.versao)
    : caminhos.documento(alvo.colecao, alvo.id);

async function consultarSnapshots(q: Query, origem: string): Promise<readonly QueryDocumentSnapshot[]> {
  try {
    const snap = await getDocs(q);
    medirLeitura(origem, snap);
    return snap.docs;
  } catch (causa) {
    const traduzido = erroDoFirebase(causa);
    if (traduzido.codigo !== 'rede.indisponivel') throw traduzido;
    return (await doCache(() => getDocsFromCache(q), traduzido)).docs;
  }
}

/** Sem rede, o cache; se nem ele puder ser lido, a falha de rede, e não um vazio (F14-T05, AF-51). */
async function doCache<T>(ler: () => Promise<T>, semRede: ErroApp): Promise<T> {
  try {
    return await ler();
  } catch {
    throw semRede;
  }
}

/** Ler só do cache: fora dele (`rede.indisponivel` no SDK), `fora`; qualquer outra falha, traduzida. */
async function soDoCache<T>(ler: () => Promise<T>, fora: T): Promise<T> {
  try {
    return await ler();
  } catch (causa) {
    const traduzido = erroDoFirebase(causa);
    if (traduzido.codigo === 'rede.indisponivel') return fora;
    throw traduzido;
  }
}

async function consultarQuery(q: Query, origem: string): Promise<readonly DocumentoLido[]> {
  const docs = await consultarSnapshots(q, origem);
  return docs.map((d) => ({ id: d.id, dados: dadosDoSnapshot(d) }));
}

/** O retrato de um listener passa pelo medidor de custo (F14-T04.a, só no emulador) antes de chegar a quem ouve. */
function medido<S extends Parameters<ReturnType<typeof medirOuvinte>>[0]>(origem: string, aoMudar: (snap: S) => void) {
  const medir = medirOuvinte(origem);
  return (snap: S) => {
    medir(snap);
    aoMudar(snap);
  };
}

export function criarLeitorFirestore(db: Firestore, caminhos: CaminhosDeLeitura): Leitor {
  const referencia = (alvo: Alvo) => doc(db, caminhoDoAlvo(caminhos, alvo));
  const lerDocumento = async (alvo: Alvo): Promise<Dados | null> => {
    try {
      const snap = await getDoc(referencia(alvo));
      medirLeitura(alvo.colecao, snap);
      return snap.exists() ? dadosDoSnapshot(snap) : null;
    } catch (causa) {
      const traduzido = erroDoFirebase(causa);
      if (traduzido.codigo !== 'rede.indisponivel') throw traduzido;
      const cache = await doCache(() => getDocFromCache(referencia(alvo)), traduzido);
      return cache.exists() ? dadosDoSnapshot(cache) : null;
    }
  };
  return {
    ouvirColecao(chave, ordem, aoMudar, aoFalhar) {
      const ref = collection(db, caminhos.colecao(chave));
      return onSnapshot(
        ordem ? query(ref, orderBy(ordem.campo, ordem.direcao)) : ref,
        medido(chave, (snap) => aoMudar(snap.docs.map((d) => ({ id: d.id, dados: dadosDoSnapshot(d) })))),
        (causa) => aoFalhar(erroDoFirebase(causa)),
      );
    },
    ouvirColecaoComFiltros(chave, filtros, ordem, aoMudar, aoFalhar) {
      const ref = collection(db, caminhos.colecao(chave));
      const restricoes = montarRestricoesFirestore(filtros, ordem);
      const q = restricoes.length > 0 ? query(ref, ...restricoes) : ref;
      return onSnapshot(
        q,
        medido(chave, (snap) => aoMudar(snap.docs.map((d) => ({ id: d.id, dados: dadosDoSnapshot(d) })))),
        (causa) => aoFalhar(erroDoFirebase(causa)),
      );
    },
    ouvirColecaoNoCache(chave, aoMudar, aoFalhar) {
      return onSnapshot(
        collection(db, caminhos.colecao(chave)),
        { source: 'cache' },
        (snap) => aoMudar(snap.docs.map((d) => ({ id: d.id, dados: dadosDoSnapshot(d) }))),
        (causa) => aoFalhar(erroDoFirebase(causa)),
      );
    },
    ouvirFiltrosComSincronia(chave, filtros, aoMudar, aoFalhar) {
      const restricoes = montarRestricoesFirestore(filtros, null);
      const ref = collection(db, caminhos.colecao(chave));
      return onSnapshot(
        restricoes.length > 0 ? query(ref, ...restricoes) : ref,
        { includeMetadataChanges: true },
        medido(chave, (snap) =>
          aoMudar(
            snap.docs.map((d) => ({ id: d.id, dados: dadosDoSnapshot(d) })),
            !snap.metadata.fromCache,
          ),
        ),
        (causa) => aoFalhar(erroDoFirebase(causa)),
      );
    },
    ouvirDocumento(alvo, aoMudar, aoFalhar) {
      return onSnapshot(
        referencia(alvo),
        medido(alvo.colecao, (snap) => aoMudar(snap.exists() ? dadosDoSnapshot(snap) : null)),
        (causa) => aoFalhar(erroDoFirebase(causa)),
      );
    },
    async lerDoCache(alvo) {
      const snap = await soDoCache(() => getDocFromCache(referencia(alvo)), null);
      return snap?.exists() ? dadosDoSnapshot(snap) : null;
    },
    lerDocumento,
    async lerDoServidor(alvo) {
      try {
        const snap = await getDocFromServer(referencia(alvo));
        medirLeitura(alvo.colecao, snap);
        return snap.exists() ? dadosDoSnapshot(snap) : null;
      } catch (causa) {
        throw erroDoFirebase(causa);
      }
    },
    async lerVersaoVigente(alvo, em) {
      const q = query(
        collection(db, caminhos.versoes(alvo.colecao, alvo.id)),
        where('vigenteDesde', '<=', em),
        orderBy('vigenteDesde', 'desc'),
        limit(1),
      );
      const encontradas = await consultarQuery(q, alvo.colecao);
      if (encontradas[0]) return encontradas[0].dados;
      const baseAlvo = alvo.id !== undefined ? { colecao: alvo.colecao, id: alvo.id } : { colecao: alvo.colecao };
      const v1 = await lerDocumento({ ...baseAlvo, versao: 1 });
      if (v1) return v1;
      return lerDocumento(baseAlvo);
    },
    async consultarColecao(chave, filtros, ordem = null, limite) {
      const restricoes = montarRestricoesFirestore(filtros, ordem, limite);
      const ref = collection(db, caminhos.colecao(chave));
      return consultarQuery(restricoes.length > 0 ? query(ref, ...restricoes) : ref, chave);
    },
    async consultarColecaoPaginada(chave, { filtros, ordem = null, limite, cursor = null }) {
      const tamanho = Math.max(1, Math.floor(limite));
      const restricoes = montarRestricoesFirestore(filtros, ordem, tamanho + 1, cursor);
      const docs = await consultarSnapshots(query(collection(db, caminhos.colecao(chave)), ...restricoes), chave);
      return paginaDosDocumentos(docs, tamanho, dadosDoSnapshot, (d) => d);
    },
    ouvirPagina(chave, { filtros, ordem = null, limite }, aoMudar, aoFalhar) {
      const tamanho = Math.max(1, Math.floor(limite));
      const restricoes = montarRestricoesFirestore(filtros, ordem, tamanho + 1);
      return onSnapshot(
        query(collection(db, caminhos.colecao(chave)), ...restricoes),
        medido(chave, (snap) => aoMudar(paginaDosDocumentos(snap.docs, tamanho, dadosDoSnapshot, (d) => d))),
        (causa) => aoFalhar(erroDoFirebase(causa)),
      );
    },
    async contarColecao(chave, filtros = []) {
      const ref = collection(db, caminhos.colecao(chave));
      const restricoes = montarRestricoesFirestore(filtros);
      const q = restricoes.length > 0 ? query(ref, ...restricoes) : ref;
      try {
        const snap = await getCountFromServer(q);
        medirContagem(chave, snap.data().count);
        return snap.data().count;
      } catch (causa) {
        const traduzido = erroDoFirebase(causa);
        if (traduzido.codigo !== 'rede.indisponivel') throw traduzido;
        return (await doCache(() => getDocsFromCache(q), traduzido)).size;
      }
    },
    async lerColecaoDoCache(chave) {
      const snap = await soDoCache(() => getDocsFromCache(collection(db, caminhos.colecao(chave))), null);
      return snap ? snap.docs.map((d) => ({ id: d.id, dados: dadosDoSnapshot(d) })) : [];
    },
  };
}

/** Leitor dos testes: entrega de novo a cada gravação no banco em memória; o cache é o próprio banco. */
export function criarLeitorEmMemoria(banco: BancoEmMemoria, caminhos: CaminhosDeLeitura): Leitor {
  const ouvir = (entregar: () => void) => {
    queueMicrotask(entregar);
    return banco.observar(entregar);
  };
  const listarDePrefixo = (prefixo: string): DocumentoLido[] =>
    banco
      .caminhos()
      .filter((c) => c.startsWith(prefixo) && !c.slice(prefixo.length).includes('/'))
      .map((c) => ({ id: c.slice(prefixo.length), dados: banco.ler(c) as Dados }));
  const daColecao = (chave: string): DocumentoLido[] => listarDePrefixo(`${caminhos.colecao(chave)}/`);
  const filtrarEOrdenar = (
    chave: string,
    filtros: readonly FiltroDeLeitura[],
    ordem: OrdemDaLeitura | null | undefined,
  ) =>
    ordenarComoConsulta(
      daColecao(chave).filter((d) => filtros.every((f) => casaFiltroDocumento(d, f))),
      filtros,
      ordem,
    );

  const paginaEmMemoria = (docs: readonly DocumentoLido[], limite: number) =>
    paginaDosDocumentos(
      docs,
      Math.max(1, Math.floor(limite)),
      (d) => d.dados,
      (d) => d.id,
    );

  return {
    ouvirColecao: (chave, ordem, aoMudar) => ouvir(() => aoMudar(filtrarEOrdenar(chave, [], ordem))),
    ouvirColecaoComFiltros: (chave, filtros, ordem, aoMudar) =>
      ouvir(() => aoMudar(filtrarEOrdenar(chave, filtros, ordem))),
    ouvirColecaoNoCache: (chave, aoMudar) => ouvir(() => aoMudar(daColecao(chave))),
    ouvirFiltrosComSincronia: (chave, filtros, aoMudar) =>
      ouvir(() => aoMudar(filtrarEOrdenar(chave, filtros, null), true)),
    ouvirDocumento(alvo, aoMudar) {
      const caminho = caminhoDoAlvo(caminhos, alvo);
      return ouvir(() => aoMudar(banco.ler(caminho)));
    },
    lerDoCache: async (alvo) => Promise.resolve(banco.ler(caminhoDoAlvo(caminhos, alvo))),
    lerDocumento: async (alvo) => Promise.resolve(banco.ler(caminhoDoAlvo(caminhos, alvo))),
    lerDoServidor: async (alvo) => Promise.resolve(banco.ler(caminhoDoAlvo(caminhos, alvo))),
    async lerVersaoVigente(alvo, em) {
      const versoes = listarDePrefixo(`${caminhos.versoes(alvo.colecao, alvo.id)}/`)
        .filter((d) => casaFiltroDocumento(d, { campo: 'vigenteDesde', op: '<=', valor: em }))
        .sort((a, b) => -compararValores(a.dados['vigenteDesde'], b.dados['vigenteDesde']));
      if (versoes[0]) return versoes[0].dados;
      const v1 = banco.ler(caminhos.versao(alvo.colecao, alvo.id, 1));
      if (v1) return v1;
      return banco.ler(caminhos.documento(alvo.colecao, alvo.id));
    },
    async consultarColecao(chave, filtros, ordem = null, limite) {
      let lista = filtrarEOrdenar(chave, filtros, ordem);
      if (limite !== undefined) lista = lista.slice(0, limite);
      return Promise.resolve(lista);
    },
    async consultarColecaoPaginada(chave, { filtros, ordem = null, limite, cursor = null }) {
      const ordenada = filtrarEOrdenar(chave, filtros, ordem);
      const inicio = typeof cursor === 'string' ? ordenada.findIndex((d) => d.id === cursor) + 1 : 0;
      const restante = ordenada.slice(inicio > 0 ? inicio : 0);
      return Promise.resolve(paginaEmMemoria(restante, limite));
    },
    ouvirPagina: (chave, { filtros, ordem = null, limite }, aoMudar) =>
      ouvir(() => aoMudar(paginaEmMemoria(filtrarEOrdenar(chave, filtros, ordem), limite))),
    contarColecao: async (chave, filtros = []) =>
      Promise.resolve(daColecao(chave).filter((d) => filtros.every((f) => casaFiltroDocumento(d, f))).length),
    lerColecaoDoCache: async (chave) => Promise.resolve(daColecao(chave)),
  };
}
