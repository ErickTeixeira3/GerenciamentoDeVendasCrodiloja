// Promoções por quantidade (F2-T04; PDVVEN-11; plano §4.8, tipos de promoção como Strategy num registro).
//
// O motor de hoje (`calculateCartPromotions`): cada promoção ativa da origem soma a quantidade e o subtotal dos itens
// do alvo; abaixo da quantidade mínima, não vale; o desconto vem da estratégia do modo, limitado ao subtotal do alvo.
// As promoções se acumulam, sem teto entre elas (M17, corrigido só no `checkout@2`, F7-T01).
import {
  centavos,
  dividirArredondando,
  minimo,
  multiplicar,
  aplicarBp,
  somar,
  ZERO,
  type Ajuste,
  type Centavos,
} from '@plataforma/dominio/dinheiro';
import { criarRegistro, type Registro } from '@plataforma/registros/registro';

export type TipoAlvo = 'geral' | 'categoria' | 'colecao' | 'produto';

export interface Promocao {
  readonly id: string;
  readonly nome: string;
  readonly ativo: boolean;
  /** Tipo de alvo; um valor desconhecido não casa com nenhum item (enum aberto, D-64). */
  readonly tipoAlvo: string;
  readonly alvoIds: readonly string[];
  /** Pelo menos 1. */
  readonly quantidadeMinima: number;
  /** Chave do registro de estratégias: `lote` ("a cada N") ou `atingiu` ("a partir de N"). */
  readonly modoAplicacao: string;
  readonly desconto: Ajuste;
  /** Origens em que vale; `null` = todas (fim do sentinela `['todas']`). */
  readonly origemIds: readonly string[] | null;
}

/** O que a promoção precisa saber de cada linha do carrinho. */
export interface LinhaParaPromocao {
  readonly produtoId: string;
  readonly categoriaId: string | null;
  readonly colecaoId: string | null;
  readonly quantidade: number;
  readonly subtotalCentavos: Centavos;
}

export interface PromocaoAplicada {
  readonly id: string;
  readonly nome: string;
  readonly descontoCentavos: Centavos;
  readonly quantidadeCasada: number;
  readonly multiplicador: number;
}

export interface EntradaDaEstrategia {
  readonly quantidade: number;
  readonly subtotalCentavos: Centavos;
  readonly quantidadeMinima: number;
  readonly desconto: Ajuste;
}

export interface EstrategiaDePromocao {
  /** Desconto bruto (antes do teto do subtotal) e o multiplicador. Só é chamada com quantidade ≥ mínima. */
  calcular(e: EntradaDaEstrategia): { descontoCentavos: Centavos; multiplicador: number };
  /** Texto da condição, que acompanha a fórmula (REGRA-21). */
  descreverCondicao(quantidadeMinima: number): string;
}

/** Lote: a cada N itens. R$: `floor(q/N) × v`. %: `S × (N·floor(q/N) / q) × v%`, sobre o preço médio. */
const lote: EstrategiaDePromocao = {
  calcular({ quantidade, subtotalCentavos, quantidadeMinima, desconto }) {
    const multiplicador = Math.floor(quantidade / quantidadeMinima);
    const descontoCentavos =
      desconto.modo === 'valor'
        ? multiplicar(desconto.centavos, multiplicador)
        : centavos(
            dividirArredondando(subtotalCentavos * quantidadeMinima * multiplicador * desconto.bp, quantidade * 10_000),
          );
    return { descontoCentavos, multiplicador };
  },
  descreverCondicao: (n) => `A cada ${n} itens`,
};

/** Atingiu: a partir de N itens. R$: `v` uma única vez. %: `S × v%`. */
const atingiu: EstrategiaDePromocao = {
  calcular({ subtotalCentavos, desconto }) {
    const descontoCentavos = desconto.modo === 'valor' ? desconto.centavos : aplicarBp(subtotalCentavos, desconto.bp);
    return { descontoCentavos, multiplicador: 1 };
  },
  descreverCondicao: (n) => `A partir de ${n} itens`,
};

/** As estratégias de hoje, no registro `promocoes.estrategias`. Um tipo novo ("leve 3, pague 2") entra registrando. */
export function criarEstrategiasV1(): Registro<EstrategiaDePromocao> {
  return criarRegistro<EstrategiaDePromocao>('promocoes.estrategias')
    .registrar('lote', lote)
    .registrar('atingiu', atingiu);
}

export const ESTRATEGIAS_V1 = criarEstrategiasV1().congelar();

const CASA_ALVO: Readonly<Record<TipoAlvo, (l: LinhaParaPromocao, ids: readonly string[]) => boolean>> = {
  geral: () => true,
  categoria: (l, ids) => l.categoriaId !== null && ids.includes(l.categoriaId),
  colecao: (l, ids) => l.colecaoId !== null && ids.includes(l.colecaoId),
  produto: (l, ids) => ids.includes(l.produtoId),
};

const valeNaOrigem = (p: Promocao, origemId: string | null) =>
  p.origemIds === null || (origemId !== null && origemId !== '' && p.origemIds.includes(origemId));

const temDesconto = (a: Ajuste) => (a.modo === 'valor' ? a.centavos > 0 : a.bp > 0);

/** Promoções aplicadas ao carrinho e o total (PDVVEN-11), na ordem da lista. */
export function calcularPromocoesV1(
  linhas: readonly LinhaParaPromocao[],
  promocoes: readonly Promocao[],
  origemId: string | null,
  estrategias: Registro<EstrategiaDePromocao> = ESTRATEGIAS_V1,
): { totalCentavos: Centavos; aplicadas: PromocaoAplicada[] } {
  const aplicadas: PromocaoAplicada[] = [];
  for (const promo of promocoes) {
    if (!promo.ativo || !valeNaOrigem(promo, origemId) || !temDesconto(promo.desconto)) continue;
    const casa = CASA_ALVO[promo.tipoAlvo as TipoAlvo] as
      ((l: LinhaParaPromocao, ids: readonly string[]) => boolean) | undefined;
    const doAlvo = casa ? linhas.filter((l) => casa(l, promo.alvoIds)) : [];
    const quantidade = doAlvo.reduce((t, l) => t + l.quantidade, 0);
    if (quantidade < promo.quantidadeMinima) continue;
    const subtotalCentavos = somar(...doAlvo.map((l) => l.subtotalCentavos));
    const bruto = estrategias.exigir(promo.modoAplicacao).calcular({
      quantidade,
      subtotalCentavos,
      quantidadeMinima: promo.quantidadeMinima,
      desconto: promo.desconto,
    });
    const descontoCentavos = minimo(subtotalCentavos, bruto.descontoCentavos);
    if (descontoCentavos > 0) {
      aplicadas.push({
        id: promo.id,
        nome: promo.nome,
        descontoCentavos,
        quantidadeCasada: quantidade,
        multiplicador: bruto.multiplicador,
      });
    }
  }
  return { totalCentavos: aplicadas.reduce((t, a) => somar(t, a.descontoCentavos), ZERO), aplicadas };
}
