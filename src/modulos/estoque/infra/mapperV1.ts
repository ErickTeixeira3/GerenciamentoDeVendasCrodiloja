// Mapper v1 do estoque (F3-T02; D-64): `Depositos` e o estoque guardado no documento do produto (`estoque` e
// `estoquePorDeposito`, até a M008).
import * as z from 'zod/mini';

import { lerV1, MAPA_V1, nomeV1, NUMERO_V1, TEXTO_V1, type DocumentoV1 } from '@plataforma/infra/v1';
import type { Deposito } from '../dominio/deposito';
import { estoqueDoProdutoDeLegado, type EstoqueDoProdutoV1 } from '../dominio/estoqueV1';

export const ESQUEMA_DEPOSITO_V1 = z.looseObject({
  nome: z.optional(z.unknown()),
  Nome: z.optional(z.unknown()),
  descricao: TEXTO_V1,
  padrao: z.optional(z.unknown()),
  excluido: z.optional(z.unknown()),
});

export const ESQUEMA_ESTOQUE_DO_PRODUTO_V1 = z.looseObject({ estoque: NUMERO_V1, estoquePorDeposito: MAPA_V1 });

export function depositoDeV1(id: string, dados: unknown): Deposito {
  const d = lerV1(ESQUEMA_DEPOSITO_V1, dados);
  return {
    id,
    nome: nomeV1(d, 'Depósito sem nome'),
    descricao: d.descricao,
    padrao: Boolean(d.padrao),
    excluido: Boolean(d.excluido),
  };
}

/** O estoque do documento do produto (cache local), base das escritas v1 sem leitura de rede (A1, A6). */
export function estoqueDoProdutoDeV1(dados: unknown): EstoqueDoProdutoV1 {
  return estoqueDoProdutoDeLegado(lerV1(ESQUEMA_ESTOQUE_DO_PRODUTO_V1, dados));
}

/** `Depositos` como as telas antigas recebem hoje (`subscribeDeposits`). */
export function depositoParaTelaV1(id: string, dados: DocumentoV1): Record<string, unknown> & { readonly id: string } {
  return {
    id,
    ...dados,
    nome: dados['nome'] || dados['Nome'] || 'Depósito sem nome',
    descricao: dados['descricao'] || '',
    padrao: Boolean(dados['padrao']),
  };
}

/** Ordem dos depósitos das telas de hoje: o padrão primeiro, depois por nome. */
export function compararDepositosV1(a: { readonly padrao?: unknown; readonly nome?: unknown }, b: typeof a): number {
  if (a.padrao && !b.padrao) return -1;
  if (!a.padrao && b.padrao) return 1;
  return String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR', { sensitivity: 'base' });
}
