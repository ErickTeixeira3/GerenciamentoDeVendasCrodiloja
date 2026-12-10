// Formatação pela localidade da loja (F4-T07.b; D-67): moeda, número, percentual, data e data e hora. Até o perfil da
// loja existir (F6), a localidade é a padrão: `pt-BR`, `BRL` e `America/Sao_Paulo`. Ninguém usa ainda: as telas da F5
// trocam por isto o "R$ " + `toFixed(2)` de hoje. Atenção na troca: o `Intl` põe um espaço fixo (U+00A0) depois do
// "R$" e separa os milhares ("R$ 1.234,50"), e as telas antigas não ("R$ 1234,50").
import { reaisDeCentavos, type Bp, type Centavos } from '../dominio/dinheiro';

export interface Localidade {
  /** Idioma e região (BCP 47), como `pt-BR`. */
  readonly idioma: string;
  /** Moeda (ISO 4217), como `BRL`. */
  readonly moeda: string;
  /** Fuso horário (IANA), como `America/Sao_Paulo`. */
  readonly fuso: string;
}

export const LOCALIDADE_PADRAO: Localidade = Object.freeze({
  idioma: 'pt-BR',
  moeda: 'BRL',
  fuso: 'America/Sao_Paulo',
});

export interface Formatacao {
  moeda(valor: Centavos): string;
  numero(valor: number, casas?: number): string;
  /** 1% = 100 bp. */
  percentual(valor: Bp): string;
  data(quando: Date | number): string;
  dataHora(quando: Date | number): string;
}

export function criarFormatacao(localidade: Localidade = LOCALIDADE_PADRAO): Formatacao {
  const { idioma, moeda, fuso } = localidade;
  const formatoDaMoeda = new Intl.NumberFormat(idioma, { style: 'currency', currency: moeda });
  const formatoDoPercentual = new Intl.NumberFormat(idioma, { style: 'percent', maximumFractionDigits: 2 });
  const formatoDaData = new Intl.DateTimeFormat(idioma, {
    timeZone: fuso,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const formatoDaDataHora = new Intl.DateTimeFormat(idioma, {
    timeZone: fuso,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  return {
    moeda: (valor) => formatoDaMoeda.format(reaisDeCentavos(valor)),
    numero: (valor, casas) =>
      new Intl.NumberFormat(
        idioma,
        casas === undefined ? {} : { minimumFractionDigits: casas, maximumFractionDigits: casas },
      ).format(valor),
    percentual: (valor) => formatoDoPercentual.format(valor / 10_000),
    data: (quando) => formatoDaData.format(quando),
    dataHora: (quando) => formatoDaDataHora.format(quando),
  };
}

/** A formatação da localidade padrão, até o perfil da loja (F6). */
export const formatacao: Formatacao = criarFormatacao();
