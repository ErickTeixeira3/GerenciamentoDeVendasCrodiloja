// Caminhos v2 para os scripts (F6-T04): as coleções declaradas pelo app, os caminhos de uma empresa e loja (pelo
// único construtor, `plataforma/tenancy/caminhos.ts`) e o caminho inverso, de um documento gravado para a chave da
// coleção, que escolhe o esquema no `audit:schema` e nas migrações.
import { COLECOES_DECLARADAS } from '@app/modulos';
import { criarRegistroDeColecoes, type DeclaracaoDeColecao } from '@plataforma/registros/colecoes';
import { criarCaminhos, type Caminhos } from '@plataforma/tenancy/caminhos';

export const REGISTRO_DE_COLECOES = criarRegistroDeColecoes(COLECOES_DECLARADAS);

/**
 * Subcoleção das versões de uma entidade versionada (D-75; documento 03, §1.1). Não é uma coleção declarada: fica
 * abaixo do documento da entidade, com o esquema `esquemaDaVersao` do manifesto.
 */
export const SUBCOLECAO_DE_VERSOES = 'Versoes';

const declaracao = (chave: string): DeclaracaoDeColecao => REGISTRO_DE_COLECOES.exigir(chave);
const EMPRESAS = declaracao('global/Empresas').nome;
const LOJAS = declaracao('empresa/Lojas').nome;

/** Caminhos v2 (`Empresas/{empresaId}/…`) e da raiz (v1) da mesma empresa e loja. */
export function caminhosDaEmpresa(empresaId: string, lojaId: string): { v2: Caminhos; raiz: Caminhos } {
  const contexto = { empresaId, lojaId };
  return {
    v2: criarCaminhos({ tipo: 'empresas' }, contexto, REGISTRO_DE_COLECOES),
    raiz: criarCaminhos({ tipo: 'raiz', contextoDaRaiz: contexto }, contexto, REGISTRO_DE_COLECOES),
  };
}

/** Caminho de `Versoes/{n}` de uma entidade. */
export const caminhoDaVersao = (caminhoDaEntidade: string, versao: number): string =>
  `${caminhoDaEntidade}/${SUBCOLECAO_DE_VERSOES}/${versao}`;

export interface CaminhoClassificado {
  /** Chave da coleção declarada (`escopo/Nome` ou `escopo/Nome/documento`). */
  readonly chave: string;
  /** É um documento de `Versoes/{n}` da entidade. */
  readonly versao: number | null;
  readonly empresaId: string | null;
  readonly lojaId: string | null;
  /** Id do documento (o da entidade, nas versões). */
  readonly id: string;
}

/** A empresa dona do que está abaixo de `Empresas/{empresaId}/`, declarado ou não; fora dela, `null`. */
export function empresaDoCaminho(caminho: string): string | null {
  const partes = caminho.split('/');
  return partes[0] === EMPRESAS && partes.length > 2 ? (partes[1] ?? null) : null;
}

/** A coleção declarada de um caminho de documento v2, ou `null` se o caminho não é de nenhuma. */
export function classificarCaminho(caminho: string): CaminhoClassificado | null {
  let partes = caminho.split('/');
  let versao: number | null = null;
  if (partes.length > 2 && partes.at(-2) === SUBCOLECAO_DE_VERSOES) {
    versao = Number(partes.at(-1));
    if (!Number.isInteger(versao) || versao < 1) return null;
    partes = partes.slice(0, -2);
  }
  if (partes.length % 2 !== 0) return null;
  let escopo: 'global' | 'empresa' | 'loja';
  let empresaId: string | null = null;
  let lojaId: string | null = null;
  let resto: string[];
  if (partes.length === 2) {
    escopo = 'global';
    resto = partes;
  } else if (partes[0] === EMPRESAS && partes.length === 4) {
    escopo = 'empresa';
    empresaId = partes[1] ?? null;
    resto = partes.slice(2);
  } else if (partes[0] === EMPRESAS && partes[2] === LOJAS && partes.length === 6) {
    escopo = 'loja';
    empresaId = partes[1] ?? null;
    lojaId = partes[3] ?? null;
    resto = partes.slice(4);
  } else {
    return null;
  }
  const [nome, id] = resto as [string, string];
  const porDocumento = `${escopo}/${nome}/${id}`;
  const chave = REGISTRO_DE_COLECOES.tem(porDocumento) ? porDocumento : `${escopo}/${nome}`;
  const d = REGISTRO_DE_COLECOES.obter(chave);
  if (!d || (d.documento && d.documento !== id)) return null;
  // Na declaração por documento, a coleção comum (por exemplo `Uso`, os meses) não pega o documento declarado à parte.
  return { chave, versao, empresaId, lojaId, id };
}
