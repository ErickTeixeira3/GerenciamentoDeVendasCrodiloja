// Formatos de dinheiro que as telas antigas mostram hoje (F2-T01, F2-T10; D-18).
//
// As telas antigas mostram "R$ 1234,56", sem separador de milhar, e mascaram o campo de preço com os dígitos ÷ 100.
// Estas funções reproduzem isso para a F2-T10 trocar as cópias sem mudar nada na tela. O formato com milhar
// (`formatarMoeda`) entra tela a tela na F5, junto com os textos (F4-T07), e este arquivo sai na F5-T08.
import { bpDePercentual, centavos, centavosDeReais, reaisDeCentavos, type Ajuste, type Centavos } from './dinheiro';

/** Número gravado de hoje (às vezes texto) → número; inválido → 0. É o `Number(x) || 0` das telas e do service. */
export function numeroV1(valor: unknown): number {
  return Number(valor) || 0;
}

/** `{ tipo: 'pct' | 'val', valor }` de hoje → `Ajuste`. `pct` é percentual; qualquer outro tipo é valor em reais. */
export function ajusteDeLegado(tipo: unknown, valor: unknown): Ajuste {
  const n = numeroV1(valor);
  return tipo === 'pct'
    ? { modo: 'percentual', bp: bpDePercentual(n) }
    : { modo: 'valor', centavos: centavosDeReais(n) };
}

/** "R$ 1234,56": o `toFixed(2).replace('.', ',')` de hoje. */
export function formatarReaisV1(reais: number): string {
  return `R$ ${reais.toFixed(2).replace('.', ',')}`;
}

/** O mesmo "R$ 1234,56", de um valor em centavos (F13-T02: as telas leem as entidades, em centavos; D-81). */
export const formatarCentavosV1 = (valor: Centavos): string => formatarReaisV1(reaisDeCentavos(valor));

/** Máscara dos campos de preço: só os dígitos, ÷ 100 ("1a2b3" → "R$ 1,23"); sem dígitos → "". */
export function mascararCentavosV1(digitado: string): string {
  const digitos = digitado.replace(/\D/g, '');
  if (!digitos) return '';
  return formatarReaisV1(centavos(Number.parseInt(digitos, 10)) / 100);
}

/**
 * Lê o texto de um campo mascarado ("R$ 1.234,56") como as telas de hoje: tira todos os pontos e troca a
 * vírgula; vazio ou inválido → 0. Para o texto que a máscara produz, é igual a `interpretarValorPtBr`.
 */
export function lerCampoDeReaisV1(texto: string): Centavos {
  if (!texto) return centavos(0);
  const normalizado = texto.replace('R$', '').replace(/\s/g, '').replace(/\./g, '').replace(',', '.').trim();
  const numero = Number.parseFloat(normalizado);
  return Number.isNaN(numero) ? centavos(0) : centavosDeReais(numero);
}
