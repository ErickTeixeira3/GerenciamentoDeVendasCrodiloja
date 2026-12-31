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
import { compararTexto } from '@plataforma/dominio/ordenacao';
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
  /** Ordem de aplicação na cascata (menor primeiro; desempate por id). */
  readonly ordem?: number;
}

/** A promoção como está gravada (F13-T01), com a exclusão lógica. */
export interface PromocaoCadastrada extends Promocao {
  readonly excluido: boolean;
}

/**
 * O que a tela de promoções grava (F13-T04): a promoção sem o id e sem a ordem (que só a criação dá), com o desconto
 * em centavos ou bp e as origens em que vale (`null` = todas, sem o sentinela `['todas']`). As lojas em que vale
 * (`escopo.lojaIds`) não são da tela: a edição mantém as gravadas (AF-32).
 */
export type DadosDaPromocao = Omit<Promocao, 'id' | 'ordem'>;

const compararPromocoes = (a: PromocaoCadastrada, b: PromocaoCadastrada): number =>
  a.ativo !== b.ativo ? (a.ativo ? -1 : 1) : compararTexto(a.nome, b.nome);

/**
 * As promoções que a venda usa (F13-T05): só as não excluídas, as ativas primeiro e depois por nome (a ordem de hoje,
 * quando a `ordem` empata), com as origens vazias como "todas" (`null`). É o que o PDV lia do formato de tela v1,
 * pelos conversores v1 das promoções, sem a ida e volta em reais.
 */
export function promocoesDaVenda(promocoes: readonly PromocaoCadastrada[]): Promocao[] {
  return promocoes
    .filter((p) => !p.excluido)
    .sort(compararPromocoes)
    .map((p) => ({
      id: p.id,
      nome: p.nome,
      ativo: p.ativo,
      tipoAlvo: p.tipoAlvo,
      alvoIds: p.alvoIds,
      quantidadeMinima: p.quantidadeMinima,
      modoAplicacao: p.modoAplicacao,
      desconto: p.desconto,
      origemIds: p.origemIds && p.origemIds.length > 0 ? p.origemIds : null,
      ...(p.ordem === undefined ? {} : { ordem: p.ordem }),
    }));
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

/**
 * O registro das estratégias, montado na raiz de composição (F14-T02.b, plano §4.8) com os tipos que as extensões
 * registraram. O nome serve às telas, que não importam os registros da plataforma.
 */
export type EstrategiasDePromocao = Registro<EstrategiaDePromocao>;

type AlvoDaLinha = Pick<LinhaParaPromocao, 'produtoId' | 'categoriaId' | 'colecaoId'>;

const CASA_ALVO: Readonly<Record<TipoAlvo, (l: AlvoDaLinha, ids: readonly string[]) => boolean>> = {
  geral: () => true,
  categoria: (l, ids) => l.categoriaId !== null && ids.includes(l.categoriaId),
  colecao: (l, ids) => l.colecaoId !== null && ids.includes(l.colecaoId),
  produto: (l, ids) => ids.includes(l.produtoId),
};

export const promocaoValeNaOrigem = (p: Promocao, origemId: string | null): boolean =>
  p.origemIds === null || (origemId !== null && origemId !== '' && p.origemIds.includes(origemId));

export const promocaoTemDesconto = (a: Ajuste): boolean => (a.modo === 'valor' ? a.centavos > 0 : a.bp > 0);

/** Itens da lista que casam com o alvo da promoção (geral, categoria, coleção ou produto). */
export function itensDoAlvoDaPromocao<T extends AlvoDaLinha>(
  linhas: readonly T[],
  promo: Pick<Promocao, 'tipoAlvo' | 'alvoIds'>,
): T[] {
  const casa = CASA_ALVO[promo.tipoAlvo as TipoAlvo] as
    ((l: AlvoDaLinha, ids: readonly string[]) => boolean) | undefined;
  return casa ? linhas.filter((l) => casa(l, promo.alvoIds)) : [];
}

/** Ordena promoções pela `ordem` ascendente (ausente no fim), com desempate determinístico por `id`. */
export function ordenarPromocoes(promocoes: readonly Promocao[]): Promocao[] {
  return [...promocoes].sort((a, b) => {
    const oa = a.ordem ?? Number.MAX_SAFE_INTEGER;
    const ob = b.ordem ?? Number.MAX_SAFE_INTEGER;
    if (oa !== ob) return oa - ob;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}

/**
 * Promoções aplicadas ao carrinho e o total (PDVVEN-11), na ordem da lista. A promoção de um tipo que esta versão não
 * conhece não é aplicada (D-64, AF-76).
 */
export function calcularPromocoesV1(
  linhas: readonly LinhaParaPromocao[],
  promocoes: readonly Promocao[],
  origemId: string | null,
  estrategias: EstrategiasDePromocao,
): { totalCentavos: Centavos; aplicadas: PromocaoAplicada[] } {
  const aplicadas: PromocaoAplicada[] = [];
  for (const promo of promocoes) {
    const estrategia = estrategias.obter(promo.modoAplicacao);
    if (!estrategia) continue;
    if (!promo.ativo || !promocaoValeNaOrigem(promo, origemId) || !promocaoTemDesconto(promo.desconto)) continue;
    const doAlvo = itensDoAlvoDaPromocao(linhas, promo);
    const quantidade = doAlvo.reduce((t, l) => t + l.quantidade, 0);
    if (quantidade < promo.quantidadeMinima) continue;
    const subtotalCentavos = somar(...doAlvo.map((l) => l.subtotalCentavos));
    const bruto = estrategia.calcular({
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
