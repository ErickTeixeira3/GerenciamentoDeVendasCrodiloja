// Em que loja a conta entra (F4-T06.a; plano §4.6, passos 3 e 4). Sem React: o `EmpresaLojaGate` usa isto com as
// lojas acessíveis, a rota atual e a última loja lembrada no aparelho.
import type { RotaLida } from '../rotas';
import type { LojaAcessivel } from '@plataforma/aplicacao/participacoes';
import { chaveDaConta, type ArmazenamentoLocal } from '@plataforma/aplicacao/armazenamentoLocal';

export type Entrada =
  | { readonly tipo: 'entrar'; readonly loja: LojaAcessivel }
  | { readonly tipo: 'escolher' }
  | { readonly tipo: 'semAcesso' };

const mesma = (a: LojaAcessivel, b: LojaAcessivel) => a.empresaId === b.empresaId && a.lojaId === b.lojaId;

/**
 * Nenhuma loja: sem acesso. A loja da URL, se a conta entra nela. Mais de uma e a URL pede a escolha: a escolha. Senão,
 * a última lembrada, se ainda vale; com uma só, ela; com várias, a escolha.
 */
export function decidirEntrada(
  lojas: readonly LojaAcessivel[],
  rota: RotaLida,
  lembrada: LojaAcessivel | null,
): Entrada {
  if (lojas.length === 0) return { tipo: 'semAcesso' };
  const daRota = rota.tipo === 'loja' ? lojas.find((l) => mesma(l, rota)) : undefined;
  if (daRota) return { tipo: 'entrar', loja: daRota };
  if (lojas.length > 1 && rota.tipo === 'escolher') return { tipo: 'escolher' };
  const valeAinda = lembrada ? lojas.find((l) => mesma(l, lembrada)) : undefined;
  if (valeAinda) return { tipo: 'entrar', loja: valeAinda };
  const [unica] = lojas;
  return lojas.length === 1 && unica ? { tipo: 'entrar', loja: unica } : { tipo: 'escolher' };
}

const AREA = 'gate';
const NOME = 'ultimaLoja';

/**
 * A última loja em que a conta entrou neste aparelho. O `EmpresaLojaGate` prefere a da conta
 * (`Usuarios/{uid}.ultimoContexto`, F12-T06) e usa esta quando aquela falta ou a conta não entra mais nela.
 */
export function lerLojaLembrada(base: ArmazenamentoLocal, uid: string): LojaAcessivel | null {
  const texto = base.ler(chaveDaConta(AREA, uid, NOME));
  if (texto === null) return null;
  try {
    const valor: unknown = JSON.parse(texto);
    const { empresaId, lojaId } = (valor ?? {}) as Record<string, unknown>;
    return typeof empresaId === 'string' && typeof lojaId === 'string' ? { empresaId, lojaId } : null;
  } catch {
    return null;
  }
}

export function lembrarLoja(base: ArmazenamentoLocal, uid: string, loja: LojaAcessivel): void {
  base.gravar(chaveDaConta(AREA, uid, NOME), JSON.stringify({ empresaId: loja.empresaId, lojaId: loja.lojaId }));
}
