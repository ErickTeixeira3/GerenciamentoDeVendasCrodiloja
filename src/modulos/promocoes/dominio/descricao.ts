// Texto do card da promoção (F2-T04; REGRA-21). A condição vem da própria estratégia e os valores vêm da promoção
// já normalizada, os mesmos que o motor usa: acaba o texto desalinhado do motor (modo ausente aparecia como
// "A partir de", mas o motor aplica "lote"; quantidade ausente aparecia como "undefined"; alvo ausente quebrava).
import { percentualDeBp } from '@plataforma/dominio/dinheiro';
import { formatarReaisV1 } from '@plataforma/dominio/dinheiroLegado';
import type { Registro } from '@plataforma/registros/registro';
import { ESTRATEGIAS_V1, type EstrategiaDePromocao, type Promocao } from './promocao';

export interface DescricaoDePromocao {
  readonly condicao: string;
  readonly desconto: string;
  /** "Todo o Carrinho" ou "CATEGORIA (2)". */
  readonly alvo: string;
}

const ROTULOS_DO_ALVO: Readonly<Record<string, string>> = {
  categoria: 'CATEGORIA',
  colecao: 'COLEÇÃO',
  produto: 'PRODUTO',
};

export function descreverPromocao(
  promo: Promocao,
  estrategias: Registro<EstrategiaDePromocao> = ESTRATEGIAS_V1,
): DescricaoDePromocao {
  const estrategia = estrategias.obter(promo.modoAplicacao);
  return {
    condicao: estrategia ? estrategia.descreverCondicao(promo.quantidadeMinima) : '',
    desconto:
      promo.desconto.modo === 'percentual'
        ? `${percentualDeBp(promo.desconto.bp)}%`
        : formatarReaisV1(promo.desconto.centavos / 100),
    alvo:
      promo.tipoAlvo === 'geral'
        ? 'Todo o Carrinho'
        : `${ROTULOS_DO_ALVO[promo.tipoAlvo] ?? promo.tipoAlvo.toUpperCase()} (${promo.alvoIds.length})`,
  };
}
