// Dinheiro e percentual (F2-T01; plano §4.4 Value Object e §5.1; AGENTS.md §4).
//
// - Dinheiro é sempre um inteiro em centavos (`Centavos`); percentual, um inteiro em pontos-base (`Bp`, 1% = 100).
// - Arredondamento: meio para cima, simétrico em torno do zero (half-up do plano §5.6).
// - Nada aqui usa float em cálculo de dinheiro: o float só aparece na conversão de valores antigos, em reais.

declare const marcaCentavos: unique symbol;
declare const marcaBp: unique symbol;

/** Valor em centavos, inteiro. */
export type Centavos = number & { readonly [marcaCentavos]: true };
/** Percentual em pontos-base, inteiro: 1% = 100, 100% = 10.000. */
export type Bp = number & { readonly [marcaBp]: true };
/** Ajuste configurável (plano §5.1): percentual ou valor fixo. */
export type Ajuste =
  { readonly modo: 'percentual'; readonly bp: Bp } | { readonly modo: 'valor'; readonly centavos: Centavos };

function exigirInteiro(n: number, tipo: string): void {
  if (!Number.isSafeInteger(n)) throw new RangeError(`${tipo} precisa ser um inteiro seguro; recebido ${n}`);
}

/** Marca um inteiro como centavos. Lança `RangeError` se não for inteiro. */
export function centavos(n: number): Centavos {
  exigirInteiro(n, 'Centavos');
  return (n === 0 ? 0 : n) as Centavos;
}

/** Marca um inteiro como pontos-base. Lança `RangeError` se não for inteiro. */
export function bp(n: number): Bp {
  exigirInteiro(n, 'Bp');
  return (n === 0 ? 0 : n) as Bp;
}

export const ZERO = centavos(0);

/**
 * Arredonda para o inteiro mais próximo, com o meio para longe do zero (2,5 → 3; −2,5 → −3).
 * Corrige o ruído do float antes (1,005 × 100 = 100,49999… vira 100,5), com 12 dígitos significativos.
 */
export function arredondarMeioParaCima(x: number): number {
  if (!Number.isFinite(x)) throw new RangeError(`Valor não finito: ${x}`);
  const limpo = Number(Math.abs(x).toPrecision(12));
  const r = Math.sign(x) * Math.floor(limpo + 0.5);
  return r === 0 ? 0 : r;
}

/** `num / den` arredondado (meio para longe do zero), com inteiros exatos. `den` precisa ser positivo. */
export function dividirArredondando(num: number, den: number): number {
  exigirInteiro(num, 'Numerador');
  exigirInteiro(den, 'Denominador');
  if (den <= 0) throw new RangeError(`Denominador precisa ser positivo; recebido ${den}`);
  const negativo = num < 0;
  const a = BigInt(Math.abs(num));
  const d = BigInt(den);
  const q = (a * 2n + d) / (d * 2n);
  const r = Number(q);
  return negativo && r !== 0 ? -r : r;
}

/** Converte um valor antigo em reais (float) para centavos, arredondando (M006: half-up). */
export function centavosDeReais(reais: number): Centavos {
  return centavos(arredondarMeioParaCima(reais * 100));
}

/** Converte centavos em reais, para gravar no formato v1 até a F6. */
export function reaisDeCentavos(valor: Centavos): number {
  return valor / 100;
}

/** Converte um percentual antigo (12,5 = 12,5%) para pontos-base, arredondando. */
export function bpDePercentual(percentual: number): Bp {
  return bp(arredondarMeioParaCima(percentual * 100));
}

/** Converte pontos-base no percentual decimal (1250 → 12,5). */
export function percentualDeBp(valor: Bp): number {
  return valor / 100;
}

/** `round(base × bp / 10000)`, meio para cima (plano §5.6). */
export function aplicarBp(base: Centavos, taxa: Bp): Centavos {
  return centavos(dividirArredondando(base * taxa, 10_000));
}

/** O ajuste tem valor: o percentual ou o valor fixo maior que zero (F13-T05; a venda ignora os zerados). */
export const ajusteComValor = (ajuste: Ajuste): boolean =>
  ajuste.modo === 'percentual' ? ajuste.bp > 0 : ajuste.centavos > 0;

/** Valor bruto de um ajuste sobre uma base: o percentual da base, ou o valor fixo (sem teto). */
export function valorDoAjuste(base: Centavos, ajuste: Ajuste): Centavos {
  return ajuste.modo === 'percentual' ? aplicarBp(base, ajuste.bp) : ajuste.centavos;
}

export function somar(...valores: readonly Centavos[]): Centavos {
  let total = 0;
  for (const v of valores) total += v;
  return centavos(total);
}

export function subtrair(a: Centavos, b: Centavos): Centavos {
  return centavos(a - b);
}

export function multiplicar(valor: Centavos, fator: number): Centavos {
  exigirInteiro(fator, 'Fator');
  return centavos(valor * fator);
}

export function minimo(a: Centavos, b: Centavos): Centavos {
  return a <= b ? a : b;
}

export function maximo(a: Centavos, b: Centavos): Centavos {
  return a >= b ? a : b;
}

/** Nunca abaixo de zero. */
export function naoNegativo(valor: Centavos): Centavos {
  return valor < 0 ? ZERO : valor;
}

/**
 * Lê um valor digitado em pt-BR e devolve centavos, ou `null` se não for um número.
 * Aceita "R$ 1.234,56", "1234,56", "12,5" (12,50), "12.50" (12,50: ponto com 1 ou 2 casas é decimal),
 * "1.234" (1.234,00: ponto com 3 casas é milhar) e "-3,5". Mais de 2 casas decimais são arredondadas.
 */
export function interpretarValorPtBr(texto: string): Centavos | null {
  let s = texto.replace(/R\$/gi, '').replace(/[\s ]/g, '');
  if (!s) return null;
  const negativo = s.startsWith('-');
  if (negativo) s = s.slice(1);
  if (s.includes(',')) {
    s = s.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, '');
  }
  if (!/^\d+(\.\d+)?$/.test(s) && !/^\.\d+$/.test(s)) return null;
  const valor = centavosDeReais(Number(s));
  return negativo ? centavos(-valor) : valor;
}

/** Lê um percentual digitado ("12,5", "12.5", "10%") e devolve pontos-base, ou `null`. */
export function interpretarPercentualPtBr(texto: string): Bp | null {
  const s = texto.replace('%', '').replace(/[\s ]/g, '').replace(',', '.');
  if (!/^-?(\d+(\.\d+)?|\.\d+)$/.test(s)) return null;
  return bpDePercentual(Number(s));
}

export type OpcoesDeMoeda = { readonly localidade?: string; readonly moeda?: string };

const formatadores = new Map<string, Intl.NumberFormat>();

/** Formata centavos como moeda, pela localidade (padrão pt-BR e BRL, D-67), com separador de milhar. */
export function formatarMoeda(valor: Centavos, opcoes: OpcoesDeMoeda = {}): string {
  const localidade = opcoes.localidade ?? 'pt-BR';
  const moeda = opcoes.moeda ?? 'BRL';
  const chave = `${localidade}|${moeda}`;
  let formatador = formatadores.get(chave);
  if (!formatador) {
    formatador = new Intl.NumberFormat(localidade, { style: 'currency', currency: moeda });
    formatadores.set(chave, formatador);
  }
  return formatador.format(valor / 100);
}

/** Formata pontos-base como percentual em pt-BR, sem casas desnecessárias (1250 → "12,5%"). */
export function formatarPercentual(valor: Bp, localidade = 'pt-BR'): string {
  return `${new Intl.NumberFormat(localidade, { maximumFractionDigits: 2 }).format(valor / 100)}%`;
}

/**
 * Divide `total` entre as `partes` de forma inteira, proporcional a cada uma, pelo método do maior resto (§5.6).
 * Soma exata e nenhuma parte recebe mais que o próprio valor (um total acima da soma é limitado à soma).
 */
export function alocarPeloMaiorResto(total: number, partes: readonly number[]): number[] {
  exigirInteiro(total, 'Total');
  const soma = partes.reduce((t, p) => {
    exigirInteiro(p, 'Parte');
    return t + p;
  }, 0);
  if (total <= 0 || soma <= 0) return partes.map(() => 0);
  const t = BigInt(Math.min(total, soma));
  const s = BigInt(soma);
  const base = partes.map((p) => (p <= 0 ? 0 : Number((t * BigInt(p)) / s)));
  let resto = Number(t) - base.reduce((x, b) => x + b, 0);
  const ordem = partes
    .map((p, i) => ({ i, p, r: p <= 0 ? -1n : (t * BigInt(p)) % s }))
    .sort((a, b) => (a.r === b.r ? a.i - b.i : a.r > b.r ? -1 : 1));
  for (const { i, p } of ordem) {
    if (resto <= 0) break;
    if ((base[i] ?? 0) < p) {
      base[i] = (base[i] ?? 0) + 1;
      resto--;
    }
  }
  return base;
}
