// O período do histórico e o do lucro (F14-T04.c; D-91, D-105): o histórico abre nos últimos 31 dias, e o lucro, que lê
// as vendas do período, é calculado sob pedido para um período de até 92 dias (o fim menos o início, como os "últimos N
// dias" do filtro, que vão de hoje − N até hoje).

/** O período padrão do histórico: os últimos 31 dias até hoje (VENHIS-02). */
export const DIAS_DO_PERIODO_PADRAO = 31;

/** O maior período em que o lucro é calculado (D-105). */
export const DIAS_MAXIMOS_DO_LUCRO = 92;

const DIA = /^(\d{4})-(\d{2})-(\d{2})$/;
const UM_DIA = 86_400_000;

function diaUtc(dia: string): number | null {
  const partes = DIA.exec(dia);
  if (!partes) return null;
  const [, ano, mes, dd] = partes;
  return Date.UTC(Number(ano), Number(mes) - 1, Number(dd));
}

/** Os dias entre o início e o fim (`AAAA-MM-DD`): 0 no mesmo dia; `null` sem início, sem fim ou com data inválida. */
export function diasDoPeriodo(inicio: string, fim: string): number | null {
  const a = diaUtc(inicio);
  const b = diaUtc(fim);
  return a === null || b === null ? null : Math.round((b - a) / UM_DIA);
}

/** O lucro só é calculado num período com início e fim, em ordem, de até 92 dias. */
export function periodoCabeNoLucro(inicio: string, fim: string): boolean {
  const dias = diasDoPeriodo(inicio, fim);
  return dias !== null && dias >= 0 && dias <= DIAS_MAXIMOS_DO_LUCRO;
}
