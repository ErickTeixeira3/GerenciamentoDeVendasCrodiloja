// Quantidade (F2-T13; plano §4.4 Value Object e §5.1; D-33; E-12 preparada).
//
// Sempre um inteiro na menor unidade do item. A Crodiloja vende unidades (`un`, 0 casas). Um produto pesável (E-12)
// guardaria gramas com `kg` e 3 casas: 1,25 kg = 1250. A venda por peso não é construída agora, só o ponto de encaixe.
import { arredondarMeioParaCima } from './dinheiro';

declare const marcaQuantidade: unique symbol;

/** Quantidade inteira na menor unidade (unidades, gramas, centímetros...). */
export type Quantidade = number & { readonly [marcaQuantidade]: true };

/** Unidade de medida da variante (`unidade` e `casasDecimais`, plano §5.2). */
export interface UnidadeDeMedida {
  readonly unidade: string;
  readonly casasDecimais: number;
}

export const UNIDADE_PADRAO: UnidadeDeMedida = { unidade: 'un', casasDecimais: 0 };

/** Marca um inteiro como quantidade. Lança `RangeError` se não for inteiro. */
export function quantidade(n: number): Quantidade {
  if (!Number.isSafeInteger(n)) throw new RangeError(`Quantidade precisa ser um inteiro seguro; recebido ${n}`);
  return (n === 0 ? 0 : n) as Quantidade;
}

const fator = (medida: UnidadeDeMedida) => 10 ** medida.casasDecimais;

/** Valor digitado (1,25 kg) → menor unidade (1250), com meio para cima. */
export const quantidadeDoDecimal = (valor: number, medida: UnidadeDeMedida = UNIDADE_PADRAO): Quantidade =>
  quantidade(arredondarMeioParaCima(valor * fator(medida)));

/** Menor unidade → valor para mostrar (1250 → 1,25). */
export const decimalDaQuantidade = (q: Quantidade, medida: UnidadeDeMedida = UNIDADE_PADRAO): number =>
  q / fator(medida);

export const somarQuantidades = (...qs: readonly Quantidade[]): Quantidade => quantidade(qs.reduce((t, q) => t + q, 0));

/** "3 un" ou "1,250 kg", pela localidade (padrão pt-BR, D-67). */
export function formatarQuantidade(
  q: Quantidade,
  medida: UnidadeDeMedida = UNIDADE_PADRAO,
  localidade = 'pt-BR',
): string {
  const n = new Intl.NumberFormat(localidade, {
    minimumFractionDigits: medida.casasDecimais,
    maximumFractionDigits: medida.casasDecimais,
  }).format(decimalDaQuantidade(q, medida));
  return `${n} ${medida.unidade}`;
}
