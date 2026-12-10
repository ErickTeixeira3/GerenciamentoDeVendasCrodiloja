// Mapper v1 das formas de pagamento (F3-T02; D-64): `Configuracoes/formasPagamento`, nos formatos novo
// (`{ taxa, desconto }`) e antigo (`{ ativo, tipo, valor }`), lidos por `configDePagamentosDeLegado` (domínio).
import * as z from 'zod/mini';

import { lerV1 } from '@plataforma/infra/v1';
import { configDePagamentosDeLegado, type ConfigDePagamentos } from '../dominio/configuracao';

export const ESQUEMA_FORMAS_V1 = z.catch(z.record(z.string(), z.unknown()), {});

export function configDePagamentosDeV1(dados: unknown): ConfigDePagamentos {
  return configDePagamentosDeLegado(lerV1(ESQUEMA_FORMAS_V1, dados));
}

/** O que as telas antigas recebem quando o documento ainda não existe (`subscribePaymentDiscounts`). */
export const formasPadraoParaTelaV1 = (): Record<string, { ativo: boolean; tipo: string; valor: number }> => ({
  pix: { ativo: false, tipo: 'pct', valor: 0 },
  dinheiro: { ativo: false, tipo: 'pct', valor: 0 },
  debito: { ativo: false, tipo: 'pct', valor: 0 },
  credito: { ativo: false, tipo: 'pct', valor: 0 },
});
