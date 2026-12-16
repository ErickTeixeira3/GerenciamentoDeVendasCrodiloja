// Leitura dos dados da sessão (F3-T03, F7-T04, F7-T07; D-72, D-75): ouvir coleções e documentos, ler versões
// históricas (`Versoes/{n}` ou `vigenteDesde <= em`), consultar coleções com filtros e ler do cache sem rede.
import {
  collection,
  doc,
  getDoc,
  getDocFromCache,
  getDocs,
  getDocsFromCache,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
  type Firestore,
  type Query,
  type QueryConstraint,
} from 'firebase/firestore';

import type { ErroApp } from '../dominio/erros';
import type { Alvo, Dados } from '../aplicacao/unidadeDeTrabalho';
import type { CaminhosDeLeitura } from '../tenancy/caminhos';
import { erroDoFirebase } from './firebase/erros';
import type { BancoEmMemoria } from './unidadeDeTrabalho/memoria';

export interface DocumentoLido {
  readonly id: string;
  readonly dados: Dados;
}

export interface OrdemDaLeitura {
  readonly campo: string;
  readonly direcao: 'asc' | 'desc';
}

export interface FiltroDeLeitura {
  readonly campo: string;
  readonly op: '==' | '<=' | '>=' | '<' | '>';
  readonly valor: unknown;
}

/** O erro chega traduzido, com o original em `causa`. */
export type AoFalhar = (erro: ErroApp) => void;

export interface Leitor {
  ouvirColecao(
    chave: string,
    ordem: OrdemDaLeitura | null,
    aoMudar: (documentos: readonly DocumentoLido[]) => void,
    aoFalhar: AoFalhar,
  ): () => void;
  ouvirDocumento(alvo: Alvo, aoMudar: (dados: Dados | null) => void, aoFalhar: AoFalhar): () => void;
  /** O documento (ou versão `alvo.versao`) como está no cache do aparelho, sem ir à rede; fora do cache, `null`. */
  lerDoCache(alvo: Alvo): Promise<Dados | null>;
  /** Lê do servidor (com fallback do cache se offline); suporta `alvo.versao` em `Versoes/{n}` (D-75). */
  lerDocumento(alvo: Alvo): Promise<Dados | null>;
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

async function consultarQuery(q: Query): Promise<readonly DocumentoLido[]> {
  try {
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, dados: d.data() }));
  } catch (causa) {
    const traduzido = erroDoFirebase(causa);
    if (traduzido.codigo === 'rede.indisponivel') {
      try {
        const cache = await getDocsFromCache(q);
        return cache.docs.map((d) => ({ id: d.id, dados: d.data() }));
      } catch {
        return [];
      }
    }
    throw traduzido;
  }
}

export function criarLeitorFirestore(db: Firestore, caminhos: CaminhosDeLeitura): Leitor {
  const referencia = (alvo: Alvo) => doc(db, caminhoDoAlvo(caminhos, alvo));
  const lerDocumento = async (alvo: Alvo): Promise<Dados | null> => {
    try {
      const snap = await getDoc(referencia(alvo));
      return snap.exists() ? snap.data() : null;
    } catch (causa) {
      const traduzido = erroDoFirebase(causa);
      if (traduzido.codigo === 'rede.indisponivel') {
        try {
          const cache = await getDocFromCache(referencia(alvo));
          return cache.exists() ? cache.data() : null;
        } catch {
          return null;
        }
      }
      throw traduzido;
    }
  };
  return {
    ouvirColecao(chave, ordem, aoMudar, aoFalhar) {
      const ref = collection(db, caminhos.colecao(chave));
      return onSnapshot(
        ordem ? query(ref, orderBy(ordem.campo, ordem.direcao)) : ref,
        (snap) => aoMudar(snap.docs.map((d) => ({ id: d.id, dados: d.data() }))),
        (causa) => aoFalhar(erroDoFirebase(causa)),
      );
    },
    ouvirDocumento(alvo, aoMudar, aoFalhar) {
      return onSnapshot(
        referencia(alvo),
        (snap) => aoMudar(snap.exists() ? snap.data() : null),
        (causa) => aoFalhar(erroDoFirebase(causa)),
      );
    },
    async lerDoCache(alvo) {
      try {
        const snap = await getDocFromCache(referencia(alvo));
        return snap.exists() ? snap.data() : null;
      } catch {
        return null;
      }
    },
    lerDocumento,
    async lerVersaoVigente(alvo, em) {
      const q = query(
        collection(db, caminhos.versoes(alvo.colecao, alvo.id)),
        where('vigenteDesde', '<=', em),
        orderBy('vigenteDesde', 'desc'),
        limit(1),
      );
      const encontradas = await consultarQuery(q);
      if (encontradas[0]) return encontradas[0].dados;
      const baseAlvo = alvo.id !== undefined ? { colecao: alvo.colecao, id: alvo.id } : { colecao: alvo.colecao };
      const v1 = await lerDocumento({ ...baseAlvo, versao: 1 });
      if (v1) return v1;
      return lerDocumento(baseAlvo);
    },
    async consultarColecao(chave, filtros, ordem = null, limite) {
      const constraints: QueryConstraint[] = filtros.map((f) => where(f.campo, f.op, f.valor));
      if (ordem) constraints.push(orderBy(ordem.campo, ordem.direcao));
      if (limite !== undefined) constraints.push(limit(limite));
      return consultarQuery(query(collection(db, caminhos.colecao(chave)), ...constraints));
    },
    async lerColecaoDoCache(chave) {
      try {
        const snap = await getDocsFromCache(collection(db, caminhos.colecao(chave)));
        return snap.docs.map((d) => ({ id: d.id, dados: d.data() }));
      } catch {
        return [];
      }
    },
  };
}

function comparar(a: unknown, b: unknown): number {
  const valor = (v: unknown) => (v instanceof Date ? v.getTime() : v);
  const [x, y] = [valor(a), valor(b)];
  if (x === y) return 0;
  if (x === undefined || x === null) return -1;
  if (y === undefined || y === null) return 1;
  return (x as number) < (y as number) ? -1 : 1;
}

const normalizarComparable = (v: unknown): unknown => {
  if (v instanceof Date) return v.getTime();
  if (v && typeof v === 'object' && 'toDate' in v && typeof v.toDate === 'function') {
    return (v as { toDate(): Date }).toDate().getTime();
  }
  if (v && typeof v === 'object' && 'seconds' in v && typeof v.seconds === 'number') {
    return v.seconds * 1000;
  }
  return v;
};

function casaFiltro(dados: Dados, f: FiltroDeLeitura): boolean {
  const a = normalizarComparable(dados[f.campo]);
  const b = normalizarComparable(f.valor);
  if (f.op === '==') return a === b;
  if (a === undefined || a === null || b === undefined || b === null) return false;
  if (f.op === '<=') return (a as number) <= (b as number);
  if (f.op === '>=') return (a as number) >= (b as number);
  if (f.op === '<') return (a as number) < (b as number);
  return (a as number) > (b as number);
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
  return {
    ouvirColecao(chave, ordem, aoMudar) {
      return ouvir(() => {
        const documentos = daColecao(chave);
        if (ordem) {
          const sinal = ordem.direcao === 'asc' ? 1 : -1;
          documentos.sort((a, b) => sinal * comparar(a.dados[ordem.campo], b.dados[ordem.campo]));
        }
        aoMudar(documentos);
      });
    },
    ouvirDocumento(alvo, aoMudar) {
      const caminho = caminhoDoAlvo(caminhos, alvo);
      return ouvir(() => aoMudar(banco.ler(caminho)));
    },
    lerDoCache: async (alvo) => Promise.resolve(banco.ler(caminhoDoAlvo(caminhos, alvo))),
    lerDocumento: async (alvo) => Promise.resolve(banco.ler(caminhoDoAlvo(caminhos, alvo))),
    async lerVersaoVigente(alvo, em) {
      const versoes = listarDePrefixo(`${caminhos.versoes(alvo.colecao, alvo.id)}/`)
        .filter((d) => casaFiltro(d.dados, { campo: 'vigenteDesde', op: '<=', valor: em }))
        .sort((a, b) => -comparar(a.dados['vigenteDesde'], b.dados['vigenteDesde']));
      if (versoes[0]) return versoes[0].dados;
      const v1 = banco.ler(caminhos.versao(alvo.colecao, alvo.id, 1));
      if (v1) return v1;
      return banco.ler(caminhos.documento(alvo.colecao, alvo.id));
    },
    async consultarColecao(chave, filtros, ordem = null, limite) {
      let lista = daColecao(chave).filter((d) => filtros.every((f) => casaFiltro(d.dados, f)));
      if (ordem) {
        const sinal = ordem.direcao === 'asc' ? 1 : -1;
        lista = [...lista].sort((a, b) => sinal * comparar(a.dados[ordem.campo], b.dados[ordem.campo]));
      }
      if (limite !== undefined) lista = lista.slice(0, limite);
      return Promise.resolve(lista);
    },
    lerColecaoDoCache: async (chave) => Promise.resolve(daColecao(chave)),
  };
}
