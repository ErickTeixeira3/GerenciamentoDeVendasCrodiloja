// Leitura conferida (F14-T01; AF-26, D-18, D-64, D-100): todo documento que a sessão lê passa pelo formato da coleção
// antes do mapper. A versão antiga é convertida (a tela recebe o formato atual); o documento fora do formato é
// registrado uma vez (`ErrosApp`, pelo destino que a composição liga) e segue para o mapper tolerante, como antes: nada
// some da tela por causa de um campo errado (D-18). Coleção sem formato passa sem conferência.
import type { RegistradorDeErros } from '../aplicacao/registradorDeErros';
import type { Alvo, Dados, Transacao, UnidadeDeTrabalho } from '../aplicacao/unidadeDeTrabalho';
import { sucesso } from '../dominio/erros';
import { lerNoFormato, type FormatoDeLeitura } from './esquemas/formato';
import { saoProvisorios } from './dadosProvisorios';
import type { FonteDeDados } from './fonteDeDados';
import type { DocumentoLido, Leitor } from './leitura';
import type { ChavesDasParticipacoes, LeituraDasParticipacoesV2 } from './participacoes/v2';

/** A empresa e a loja da leitura: sem loja na sessão da empresa, e `null` nas leituras globais. */
export type OndeDaLeitura = { readonly empresaId: string; readonly lojaId: string | null } | null;

export interface ProblemaDeFormato {
  readonly colecao: string;
  readonly id: string;
  readonly problema: string;
}

/** Para onde vai o problema; `onde` é a empresa e a loja da sessão (`null` nas leituras globais). */
export type DestinoDosProblemas = (problema: ProblemaDeFormato, onde: OndeDaLeitura) => void;

export interface ConferenciaDeLeitura {
  /** Os dados no formato atual (convertidos), ou os mesmos dados quando não há formato ou estão fora dele. */
  conferir(colecao: string, id: string, dados: Dados, onde: OndeDaLeitura, daVersao?: boolean): Dados;
  /** Liga o destino dos problemas; os de antes (até o limite) vão na hora. */
  ligar(destino: DestinoDosProblemas): void;
}

/** Um problema por coleção e motivo na sessão do app, e no máximo estes (sem tempestade de gravações). */
export const LIMITE_DE_PROBLEMAS = 20;
/** Documentos válidos guardados pela `versao` (a validação não se repete a cada aviso do listener). */
const LIMITE_DE_VALIDOS = 5000;

export function criarConferenciaDeLeitura(formatos: Readonly<Record<string, FormatoDeLeitura>>): ConferenciaDeLeitura {
  const validos = new Map<string, string>();
  const vistos = new Set<string>();
  let pendentes: { readonly problema: ProblemaDeFormato; readonly onde: OndeDaLeitura }[] = [];
  let destino: DestinoDosProblemas | null = null;

  const anotar = (problema: ProblemaDeFormato, onde: OndeDaLeitura) => {
    const chave = `${problema.colecao}|${problema.problema}`;
    if (vistos.has(chave) || vistos.size >= LIMITE_DE_PROBLEMAS) return;
    vistos.add(chave);
    if (destino) destino(problema, onde);
    else pendentes.push({ problema, onde });
  };

  return {
    conferir(colecao, id, dados, onde, daVersao = false) {
      // O documento declarado à parte na mesma coleção (`Uso/atual`, D-73) tem o formato dele, e não o da lista.
      const doDocumento = `${colecao}/${id}`;
      const chaveDoFormato = Object.hasOwn(formatos, doDocumento) ? doDocumento : colecao;
      const formato = Object.hasOwn(formatos, chaveDoFormato) ? formatos[chaveDoFormato] : undefined;
      if (!formato) return dados;
      // Sem a confirmação do servidor, o documento pode estar incompleto: só converte, sem julgar (`dadosProvisorios.ts`).
      if (saoProvisorios(dados)) return lerNoFormato(formato, dados, { daVersao, validar: false }).dados;
      const versao = dados['versao'];
      const schemaVersao = dados['schemaVersao'];
      // Só a entidade editável tem `versao`, que muda a cada escrita: a mesma `versao` é o mesmo documento.
      const guardavel = typeof versao === 'number' && typeof schemaVersao === 'number';
      const chave = guardavel ? `${onde?.empresaId ?? ''}|${onde?.lojaId ?? ''}|${colecao}|${id}|${daVersao}` : null;
      const marca = guardavel ? `${versao}|${schemaVersao}` : null;
      const jaValido = chave !== null && validos.get(chave) === marca;
      const lido = lerNoFormato(formato, dados, { daVersao, validar: !jaValido });
      if (!lido.ok) {
        anotar({ colecao, id, problema: lido.problema }, onde);
        return lido.dados;
      }
      if (chave !== null && marca !== null && !jaValido) {
        if (validos.size >= LIMITE_DE_VALIDOS) validos.clear();
        validos.set(chave, marca);
      }
      return lido.dados;
    },
    ligar(novo) {
      destino = novo;
      const antes = pendentes;
      pendentes = [];
      for (const p of antes) novo(p.problema, p.onde);
    },
  };
}

type Conferir = (colecao: string, id: string, dados: Dados, daVersao?: boolean) => Dados;

/** O documento conferido; o mesmo objeto quando nada mudou (listeners e memos comparam pela referência). */
const conferirDocumento = (conferir: Conferir, colecao: string, d: DocumentoLido): DocumentoLido => {
  const dados = conferir(colecao, d.id, d.dados);
  return dados === d.dados ? d : { id: d.id, dados };
};
const conferirDocumentos = (conferir: Conferir, colecao: string, lista: readonly DocumentoLido[]) =>
  lista.map((d) => conferirDocumento(conferir, colecao, d));
const conferirDoAlvo = (conferir: Conferir, alvo: Alvo, dados: Dados | null, daVersao = alvo.versao !== undefined) =>
  dados === null ? null : conferir(alvo.colecao, alvo.id ?? '', dados, daVersao);

/** O leitor com cada documento conferido pelo formato da coleção. */
export function conferirLeitor(leitor: Leitor, conferencia: ConferenciaDeLeitura, onde: OndeDaLeitura): Leitor {
  const conferir: Conferir = (colecao, id, dados, daVersao) => conferencia.conferir(colecao, id, dados, onde, daVersao);
  return {
    ouvirColecao: (chave, ordem, aoMudar, aoFalhar) =>
      leitor.ouvirColecao(chave, ordem, (docs) => aoMudar(conferirDocumentos(conferir, chave, docs)), aoFalhar),
    ouvirColecaoComFiltros: (chave, filtros, ordem, aoMudar, aoFalhar) =>
      leitor.ouvirColecaoComFiltros(
        chave,
        filtros,
        ordem,
        (docs) => aoMudar(conferirDocumentos(conferir, chave, docs)),
        aoFalhar,
      ),
    ouvirColecaoNoCache: (chave, aoMudar, aoFalhar) =>
      leitor.ouvirColecaoNoCache(chave, (docs) => aoMudar(conferirDocumentos(conferir, chave, docs)), aoFalhar),
    ouvirFiltrosComSincronia: (chave, filtros, aoMudar, aoFalhar) =>
      leitor.ouvirFiltrosComSincronia(
        chave,
        filtros,
        (docs, sincronizado) => aoMudar(conferirDocumentos(conferir, chave, docs), sincronizado),
        aoFalhar,
      ),
    ouvirDocumento: (alvo, aoMudar, aoFalhar) =>
      leitor.ouvirDocumento(alvo, (dados) => aoMudar(conferirDoAlvo(conferir, alvo, dados)), aoFalhar),
    lerDoCache: async (alvo) => conferirDoAlvo(conferir, alvo, await leitor.lerDoCache(alvo)),
    lerDocumento: async (alvo) => conferirDoAlvo(conferir, alvo, await leitor.lerDocumento(alvo)),
    lerDoServidor: async (alvo) => conferirDoAlvo(conferir, alvo, await leitor.lerDoServidor(alvo)),
    // A versão vigente vem de `Versoes/{n}` (com `vigenteDesde`) ou, na falta, é o próprio documento.
    lerVersaoVigente: async (alvo, em) => {
      const dados = await leitor.lerVersaoVigente(alvo, em);
      return conferirDoAlvo(conferir, alvo, dados, dados !== null && 'vigenteDesde' in dados);
    },
    consultarColecao: async (chave, filtros, ordem, limite) =>
      conferirDocumentos(conferir, chave, await leitor.consultarColecao(chave, filtros, ordem, limite)),
    consultarNoServidor: async (chave) => conferirDocumentos(conferir, chave, await leitor.consultarNoServidor(chave)),
    consultarColecaoPaginada: async (chave, opcoes) => {
      const pagina = await leitor.consultarColecaoPaginada(chave, opcoes);
      return { ...pagina, documentos: conferirDocumentos(conferir, chave, pagina.documentos) };
    },
    ouvirPagina: (chave, opcoes, aoMudar, aoFalhar) =>
      leitor.ouvirPagina(
        chave,
        opcoes,
        (pagina) => aoMudar({ ...pagina, documentos: conferirDocumentos(conferir, chave, pagina.documentos) }),
        aoFalhar,
      ),
    contarColecao: (chave, filtros) => leitor.contarColecao(chave, filtros),
    lerColecaoDoCache: async (chave) => conferirDocumentos(conferir, chave, await leitor.lerColecaoDoCache(chave)),
  };
}

/** A Unidade de Trabalho com as leituras da transação conferidas (as escritas passam direto). */
export function conferirUnidade(
  unidade: UnidadeDeTrabalho,
  conferencia: ConferenciaDeLeitura,
  onde: OndeDaLeitura,
): UnidadeDeTrabalho {
  const conferir: Conferir = (colecao, id, dados, daVersao) => conferencia.conferir(colecao, id, dados, onde, daVersao);
  const transacao = (t: Transacao): Transacao => ({
    criar: (alvo, dados) => t.criar(alvo, dados),
    mesclar: (alvo, dados) => t.mesclar(alvo, dados),
    atualizarParcial: (alvo, campos) => t.atualizarParcial(alvo, campos),
    incrementar: (alvo, deltas, extras) => t.incrementar(alvo, deltas, extras),
    ler: async (alvo) => conferirDoAlvo(conferir, alvo, await t.ler(alvo)),
    exigirVersao: async (alvo, versao) => {
      const r = await t.exigirVersao(alvo, versao);
      return r.ok ? sucesso(conferirDoAlvo(conferir, alvo, r.valor) ?? r.valor) : r;
    },
  });
  return {
    lote: () => unidade.lote(),
    emTransacao: (executar) => unidade.emTransacao((t) => executar(transacao(t))),
  };
}

/** As participações (os `Membros` da conta e as `Empresas`) conferidas. */
function conferirParticipacoes(
  leitura: LeituraDasParticipacoesV2,
  chaves: ChavesDasParticipacoes,
  conferencia: ConferenciaDeLeitura,
): LeituraDasParticipacoesV2 {
  const conferir: Conferir = (colecao, id, dados, daVersao) => conferencia.conferir(colecao, id, dados, null, daVersao);
  return {
    membrosDaConta: async (uid) =>
      (await leitura.membrosDaConta(uid)).map((m) => {
        const dados = conferir(chaves.membros, `${m.empresaId}/${uid}`, m.dados);
        return dados === m.dados ? m : { empresaId: m.empresaId, dados };
      }),
    empresa: async (empresaId) => {
      const d = await leitura.empresa(empresaId);
      return d && conferirDocumento(conferir, chaves.empresas, d);
    },
    empresas: async () => conferirDocumentos(conferir, chaves.empresas, await leitura.empresas()),
  };
}

/** A fonte de dados com todas as leituras conferidas: as da sessão, as da empresa, as globais e as das participações. */
export function conferirFonteDeDados(fonte: FonteDeDados, conferencia: ConferenciaDeLeitura): FonteDeDados {
  return {
    abrirSessao(contexto) {
      const sessao = fonte.abrirSessao(contexto);
      return {
        caminhos: sessao.caminhos,
        unidadeDeTrabalho: conferirUnidade(sessao.unidadeDeTrabalho, conferencia, contexto),
        leitor: conferirLeitor(sessao.leitor, conferencia, contexto),
      };
    },
    abrirEmpresa(empresaId) {
      const empresa = fonte.abrirEmpresa(empresaId);
      const onde = { empresaId, lojaId: null };
      return {
        unidadeDeTrabalho: conferirUnidade(empresa.unidadeDeTrabalho, conferencia, onde),
        leitor: conferirLeitor(empresa.leitor, conferencia, onde),
      };
    },
    leitorGlobal: () => conferirLeitor(fonte.leitorGlobal(), conferencia, null),
    unidadeGlobal: () => conferirUnidade(fonte.unidadeGlobal(), conferencia, null),
    leitorDeParticipacoes: (chaves) => conferirParticipacoes(fonte.leitorDeParticipacoes(chaves), chaves, conferencia),
  };
}

/**
 * O destino dos problemas no `ErrosApp` (D-78): uma mensagem por coleção e motivo (o id do erro é determinístico pela
 * mensagem), com o documento no contexto, para o diagnóstico do admin.
 */
export const destinoNosErrosDoApp =
  (erros: RegistradorDeErros): DestinoDosProblemas =>
  (p, onde) => {
    void erros.registrar(`Documento fora do formato em ${p.colecao}: ${p.problema}`, {
      empresaId: onde?.empresaId ?? null,
      lojaId: onde?.lojaId ?? null,
      contexto: { colecao: p.colecao, documento: p.id, problema: p.problema },
    });
  };
