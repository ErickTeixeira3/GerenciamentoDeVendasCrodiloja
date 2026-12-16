// O ÚNICO construtor de caminhos do Firestore (F3-T08; D-25, D-56, D-72; plano §4.3 e §4.7). Monta texto, sem
// Firebase, e só a infra o importa. Telas e casos de uso nunca recebem um caminho: os repositórios são criados com
// um `Caminhos` da empresa e da loja da sessão.
//
// Dois layouts:
// - `raiz`: o de hoje (v1), com as coleções na raiz do banco. Só atende o contexto da raiz (Crodiloja, loja
//   principal), recebido como dado: outro contexto é recusado, para nada de outra empresa cair na raiz;
// - `empresas`: o v2, `Empresas/{empresaId}/…` e `Empresas/{empresaId}/Lojas/{lojaId}/…`. Entra na F6-T02.
import { ehIdDeDocumento } from '../dominio/ids';
import type { DeclaracaoDeColecao } from '../registros/colecoes';
import type { Registro } from '../registros/registro';

export interface ContextoDeTenancy {
  readonly empresaId: string;
  readonly lojaId: string;
}

export type LayoutDeCaminhos =
  { readonly tipo: 'raiz'; readonly contextoDaRaiz: ContextoDeTenancy } | { readonly tipo: 'empresas' };

export interface Caminhos {
  readonly layout: LayoutDeCaminhos['tipo'];
  readonly contexto: ContextoDeTenancy;
  /** Caminho da coleção declarada com esta chave (`escopo/Nome`). */
  colecao(chave: string): string;
  /** Caminho de um documento. Na declaração por documento (`escopo/Configuracoes/<id>`), sem `id`. */
  documento(chave: string, id?: string): string;
  /** Documento `Versoes/{versao}` de uma entidade versionada (D-75): `{documento}/Versoes/{versao}`. */
  versao(chave: string, id: string | undefined, versao: number): string;
  /** Subcoleção `Versoes` de uma entidade versionada (D-75): `{documento}/Versoes`. */
  versoes(chave: string, id?: string): string;
  /** Nome para `collectionGroup`. Só `empresa/Membros` (plano §4.3): a única consulta entre empresas. */
  grupoDeColecoes(chave: string): string;
}

/** O que um leitor precisa dos caminhos: coleção, documento e versões. */
export type CaminhosDeLeitura = Pick<Caminhos, 'colecao' | 'documento' | 'versao' | 'versoes'>;

const GRUPOS_PERMITIDOS = new Set(['empresa/Membros']);

function nomeDoGrupo(colecoes: Registro<DeclaracaoDeColecao>, chave: string): string {
  if (!GRUPOS_PERMITIDOS.has(chave)) throw new Error(`Caminhos: collectionGroup só em empresa/Membros, não ${chave}`);
  return colecoes.exigir(chave).nome;
}

function exigirId(id: string, oQue: string): string {
  if (!ehIdDeDocumento(id)) throw new Error(`Caminhos: ${oQue} inválido: ${JSON.stringify(id)}`);
  return id;
}

export function criarCaminhos(
  layout: LayoutDeCaminhos,
  contexto: ContextoDeTenancy,
  colecoes: Registro<DeclaracaoDeColecao>,
): Caminhos {
  const empresaId = exigirId(contexto.empresaId, 'empresaId');
  const lojaId = exigirId(contexto.lojaId, 'lojaId');
  if (
    layout.tipo === 'raiz' &&
    (layout.contextoDaRaiz.empresaId !== empresaId || layout.contextoDaRaiz.lojaId !== lojaId)
  ) {
    throw new Error(
      `Caminhos: o layout raiz só atende ${layout.contextoDaRaiz.empresaId}/${layout.contextoDaRaiz.lojaId}, ` +
        `não ${empresaId}/${lojaId}`,
    );
  }

  const baseDoEscopo = (d: DeclaracaoDeColecao): string => {
    if (d.escopo === 'global') return d.nome;
    if (layout.tipo === 'raiz') return d.nomeNaRaiz ?? d.nome;
    const daEmpresa = `Empresas/${empresaId}`;
    return d.escopo === 'empresa' ? `${daEmpresa}/${d.nome}` : `${daEmpresa}/Lojas/${lojaId}/${d.nome}`;
  };

  const documento = (chave: string, id?: string): string => {
    const d = colecoes.exigir(chave);
    if (d.documento) {
      if (id !== undefined) throw new Error(`Caminhos: ${chave} já é um documento; não recebe id`);
      return `${baseDoEscopo(d)}/${d.documento}`;
    }
    if (id === undefined) throw new Error(`Caminhos: ${chave} exige o id do documento`);
    return `${baseDoEscopo(d)}/${exigirId(id, `id em ${chave}`)}`;
  };

  return {
    layout: layout.tipo,
    contexto: { empresaId, lojaId },
    colecao(chave) {
      const d = colecoes.exigir(chave);
      if (d.documento) throw new Error(`Caminhos: ${chave} é declarada por documento; use documento("${chave}")`);
      return baseDoEscopo(d);
    },
    documento,
    versoes: (chave, id) => `${documento(chave, id)}/Versoes`,
    versao(chave, id, versao) {
      if (!Number.isInteger(versao) || versao < 1) throw new Error(`Caminhos: versão inválida em ${chave}: ${versao}`);
      return `${documento(chave, id)}/Versoes/${versao}`;
    },
    grupoDeColecoes: (chave) => nomeDoGrupo(colecoes, chave),
  };
}

/**
 * Caminhos só das coleções globais (`Sistema`, `Planos`…), sem empresa nem loja (F4-T06.a): o que o app lê antes de
 * escolher a loja, como a versão mínima (D-44). Uma coleção de empresa ou de loja é recusada, menos o grupo
 * `empresa/Membros` (F6-T02.b), pelo qual a conta descobre as próprias participações.
 */
/** Os caminhos de antes da sessão: os globais e o grupo `empresa/Membros` (de que empresas a conta é membro). */
export type CaminhosGlobais = CaminhosDeLeitura & Pick<Caminhos, 'grupoDeColecoes'>;

export function criarCaminhosGlobais(colecoes: Registro<DeclaracaoDeColecao>): CaminhosGlobais {
  const global = (chave: string): DeclaracaoDeColecao => {
    const d = colecoes.exigir(chave);
    if (d.escopo !== 'global') throw new Error(`Caminhos globais: ${chave} é de ${d.escopo}, não global`);
    return d;
  };
  const docGlobal = (chave: string, id?: string): string => {
    const d = global(chave);
    if (d.documento) {
      if (id !== undefined) throw new Error(`Caminhos: ${chave} já é um documento; não recebe id`);
      return `${d.nome}/${d.documento}`;
    }
    if (id === undefined) throw new Error(`Caminhos: ${chave} exige o id do documento`);
    return `${d.nome}/${exigirId(id, `id em ${chave}`)}`;
  };
  return {
    colecao(chave) {
      const d = global(chave);
      if (d.documento) throw new Error(`Caminhos: ${chave} é declarada por documento; use documento("${chave}")`);
      return d.nome;
    },
    documento: docGlobal,
    versoes: (chave, id) => `${docGlobal(chave, id)}/Versoes`,
    versao(chave, id, versao) {
      if (!Number.isInteger(versao) || versao < 1) throw new Error(`Caminhos: versão inválida em ${chave}: ${versao}`);
      return `${docGlobal(chave, id)}/Versoes/${versao}`;
    },
    grupoDeColecoes: (chave) => nomeDoGrupo(colecoes, chave),
  };
}
