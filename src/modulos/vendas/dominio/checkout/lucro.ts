// Cálculo puro de custo e lucro fora do motor do PDV (F7-T01; D-29, D-30; plano §5.6).
// Quem não tem permissão `custo.ver` nunca recebe custos nem calcula lucro.
import { multiplicar, somar, subtrair, ZERO, type Centavos } from '@plataforma/dominio/dinheiro';

export interface ItemParaCusto {
  readonly quantidade: number;
  readonly custoUnitarioCentavos: Centavos;
}

export interface EntradaDoLucro {
  readonly totalCentavos: Centavos;
  readonly custoCentavos: Centavos;
  readonly taxaCentavos: Centavos;
  readonly comissaoCentavos: Centavos;
}

export interface RegistroDeCustoHistorico {
  readonly desde: Date | number;
  readonly custoCentavos: Centavos;
}

/** Soma `quantidade × custoUnitarioCentavos` de cada item. */
export function calcularCustoTotal(itens: readonly ItemParaCusto[]): Centavos {
  return itens.reduce((acc, item) => somar(acc, multiplicar(item.custoUnitarioCentavos, item.quantidade)), ZERO);
}

/** D-30: `lucro = total − custo − taxa − comissão` (o total já desconta todos os descontos). */
export function calcularLucro({
  totalCentavos,
  custoCentavos,
  taxaCentavos,
  comissaoCentavos,
}: EntradaDoLucro): Centavos {
  return subtrair(subtrair(subtrair(totalCentavos, custoCentavos), taxaCentavos), comissaoCentavos);
}

const msDe = (v: Date | number): number => (v instanceof Date ? v.getTime() : v);

/**
 * D-29: custo vigente na data `em` a partir do histórico (ordenado por `desde`, pegando o último `<= em`).
 * Quando não há entrada anterior à data, usa a entrada mais antiga do histórico ou `custoAtualCentavos` se vazio.
 */
export function custoVigenteEm(
  historico: readonly RegistroDeCustoHistorico[],
  custoAtualCentavos: Centavos,
  em: Date | number,
): Centavos {
  if (historico.length === 0) return custoAtualCentavos;
  const alvo = msDe(em);
  const ordenado = [...historico].sort((a, b) => msDe(a.desde) - msDe(b.desde));
  let escolhido: RegistroDeCustoHistorico | undefined;
  for (const entrada of ordenado) {
    if (msDe(entrada.desde) <= alvo) escolhido = entrada;
    else break;
  }
  return (escolhido ?? ordenado[0])?.custoCentavos ?? custoAtualCentavos;
}
