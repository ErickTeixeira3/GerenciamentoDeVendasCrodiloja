// Registro de etapas da cascata do checkout@2 (F7-T01; D-09 a D-12, D-31, D-73; plano §4.8 e §5.6).
// Uma etapa nova (como desconto de cliente, E-01) entra registrando uma entrada com a posição (`ordem`) numa versão
// nova do motor, sem editar as etapas existentes.
import { ajusteLigado, type FormasDePagamento } from '@modulos/pagamentos/publico/dominio';
import {
  itensDoAlvoDaPromocao,
  ordenarPromocoes,
  promocaoTemDesconto,
  promocaoValeNaOrigem,
  type EstrategiasDePromocao,
} from '@modulos/promocoes/publico/dominio';
import {
  alocarPeloMaiorResto,
  centavos,
  minimo,
  somar,
  subtrair,
  valorDoAjuste,
  ZERO,
  type Ajuste,
  type Centavos,
} from '@plataforma/dominio/dinheiro';
import { criarRegistro, type Registro } from '@plataforma/registros/registro';
import { linhaParaPromocao, subtotalDoItem, type ItemDoCarrinho } from './carrinho';
import type { ContextoDoCheckout } from './checkoutV1';

export type TipoDeAjusteV2 = 'PROMOCAO' | 'DESCONTO_REGRA' | 'FORMA_PAGAMENTO' | 'MANUAL' | (string & {});

export interface AjusteCalculadoV2 {
  readonly chave: string;
  readonly tipo: TipoDeAjusteV2;
  readonly refId: string | null;
  readonly nome: string;
  readonly config: Ajuste | null;
  readonly baseCentavos: Centavos;
  readonly valorCentavos: Centavos;
  readonly automatico: boolean;
  readonly desligado: boolean;
}

export interface EstadoDaCascata {
  readonly itens: readonly ItemDoCarrinho[];
  readonly restantePorItem: readonly Centavos[];
  readonly alocadoPorItem: readonly Centavos[];
  readonly ajustes: readonly AjusteCalculadoV2[];
}

export interface EntradaDoCheckoutV2 {
  readonly contexto: ContextoDoCheckout;
  readonly descontoManual: Ajuste | null;
  readonly descontosDesligados: readonly string[];
  /** Os registros montados na raiz de composição (F14-T02.b, plano §4.8): um tipo de promoção ou uma forma nova vale. */
  readonly estrategiasDePromocao: EstrategiasDePromocao;
  readonly formas: FormasDePagamento;
}

export interface EtapaDoCheckout {
  readonly id: string;
  /** Posição na cascata (menor executa primeiro; desempate por id). */
  readonly ordem: number;
  executar(estado: EstadoDaCascata, entrada: EntradaDoCheckoutV2): EstadoDaCascata;
}

/** Chave determinística de cada ajuste para `descontosDesligados` (D-12). */
export function chaveDoAjusteV2(tipo: TipoDeAjusteV2, refId: string | null): string {
  if (tipo === 'PROMOCAO') return `promocao:${refId ?? ''}`;
  if (tipo === 'DESCONTO_REGRA') return `regra:${refId ?? ''}`;
  if (tipo === 'FORMA_PAGAMENTO') return `forma:${refId ?? ''}`;
  return tipo.toLowerCase();
}

const ajustePositivo = (a: Ajuste): boolean => (a.modo === 'valor' ? a.centavos > 0 : a.bp > 0);

/** Aloca `valorCentavos` proporcionalmente ao restante dos itens em `indices` pelo método do maior resto (§5.6). */
export function aplicarDescontoNosItens(
  estado: EstadoDaCascata,
  indices: readonly number[],
  valorCentavos: Centavos,
): Pick<EstadoDaCascata, 'restantePorItem' | 'alocadoPorItem'> {
  if (valorCentavos <= 0 || indices.length === 0) {
    return { restantePorItem: estado.restantePorItem, alocadoPorItem: estado.alocadoPorItem };
  }
  const partes = indices.map((i) => estado.restantePorItem[i] ?? ZERO);
  const alocacoes = alocarPeloMaiorResto(valorCentavos, partes);
  const restantePorItem = [...estado.restantePorItem];
  const alocadoPorItem = [...estado.alocadoPorItem];
  indices.forEach((indiceItem, pos) => {
    const alocado = centavos(alocacoes[pos] ?? 0);
    restantePorItem[indiceItem] = subtrair(restantePorItem[indiceItem] ?? ZERO, alocado);
    alocadoPorItem[indiceItem] = somar(alocadoPorItem[indiceItem] ?? ZERO, alocado);
  });
  return { restantePorItem, alocadoPorItem };
}

function aplicarAjusteGlobal(
  estado: EstadoDaCascata,
  entrada: EntradaDoCheckoutV2,
  dados: {
    chave: string;
    tipo: TipoDeAjusteV2;
    refId: string | null;
    nome: string;
    config: Ajuste | null;
    automatico: boolean;
  },
): EstadoDaCascata {
  if (!dados.config || !ajustePositivo(dados.config)) return estado;
  const baseCentavos = somar(...estado.restantePorItem);
  const desligado = dados.automatico && entrada.descontosDesligados.includes(dados.chave);
  if (desligado) {
    return {
      ...estado,
      ajustes: [...estado.ajustes, { ...dados, baseCentavos, valorCentavos: ZERO, desligado: true }],
    };
  }
  const valorCentavos = minimo(baseCentavos, valorDoAjuste(baseCentavos, dados.config));
  if (valorCentavos <= 0) return estado;
  const todosIndices = estado.itens.map((_, i) => i);
  const proximo = aplicarDescontoNosItens(estado, todosIndices, valorCentavos);
  return {
    ...estado,
    ...proximo,
    ajustes: [...estado.ajustes, { ...dados, baseCentavos, valorCentavos, desligado: false }],
  };
}

const etapaPromocoes: EtapaDoCheckout = {
  id: 'promocoes@2',
  ordem: 100,
  executar(estado, entrada) {
    const estrategias = entrada.estrategiasDePromocao;
    let atual = estado;
    for (const promo of ordenarPromocoes(entrada.contexto.promocoes)) {
      // Um tipo que esta versão não conhece não é aplicado (D-64; F15-T05.g, AF-76).
      const estrategia = estrategias.obter(promo.modoAplicacao);
      if (
        !estrategia ||
        !promo.ativo ||
        !promocaoValeNaOrigem(promo, entrada.contexto.origemId) ||
        !promocaoTemDesconto(promo.desconto)
      )
        continue;
      const linhasComIndice = atual.itens.map((it, indice) => ({
        ...linhaParaPromocao(it),
        indice,
        restante: atual.restantePorItem[indice] ?? ZERO,
      }));
      const doAlvo = itensDoAlvoDaPromocao(linhasComIndice, promo);
      const quantidade = doAlvo.reduce((t, l) => t + l.quantidade, 0);
      if (quantidade < promo.quantidadeMinima) continue;
      const baseCentavos = somar(...doAlvo.map((l) => l.restante));
      const chave = chaveDoAjusteV2('PROMOCAO', promo.id);
      const desligado = entrada.descontosDesligados.includes(chave);
      if (desligado) {
        atual = {
          ...atual,
          ajustes: [
            ...atual.ajustes,
            {
              chave,
              tipo: 'PROMOCAO',
              refId: promo.id,
              nome: promo.nome,
              config: promo.desconto,
              baseCentavos,
              valorCentavos: ZERO,
              automatico: true,
              desligado: true,
            },
          ],
        };
        continue;
      }
      const bruto = estrategia.calcular({
        quantidade,
        subtotalCentavos: baseCentavos,
        quantidadeMinima: promo.quantidadeMinima,
        desconto: promo.desconto,
      });
      const valorCentavos = minimo(baseCentavos, bruto.descontoCentavos);
      if (valorCentavos <= 0) continue;
      const proximo = aplicarDescontoNosItens(
        atual,
        doAlvo.map((l) => l.indice),
        valorCentavos,
      );
      atual = {
        ...atual,
        ...proximo,
        ajustes: [
          ...atual.ajustes,
          {
            chave,
            tipo: 'PROMOCAO',
            refId: promo.id,
            nome: promo.nome,
            config: promo.desconto,
            baseCentavos,
            valorCentavos,
            automatico: true,
            desligado: false,
          },
        ],
      };
    }
    return atual;
  },
};

const etapaDescontoRegra: EtapaDoCheckout = {
  id: 'descontoRegra@2',
  ordem: 200,
  executar(estado, entrada) {
    const regra = entrada.contexto.regra;
    if (!regra?.descontoPadrao) return estado;
    return aplicarAjusteGlobal(estado, entrada, {
      chave: chaveDoAjusteV2('DESCONTO_REGRA', regra.id),
      tipo: 'DESCONTO_REGRA',
      refId: regra.id,
      nome: 'Desconto da regra',
      config: regra.descontoPadrao,
      automatico: true,
    });
  },
};

const etapaFormaPagamento: EtapaDoCheckout = {
  id: 'formaPagamento@2',
  ordem: 300,
  executar(estado, entrada) {
    const { pagamentos, formaId } = entrada.contexto;
    const config = ajusteLigado(pagamentos, formaId, 'desconto');
    if (!config) return estado;
    const nome = entrada.formas.obter(formaId)?.rotulo ?? formaId.toUpperCase();
    return aplicarAjusteGlobal(estado, entrada, {
      chave: chaveDoAjusteV2('FORMA_PAGAMENTO', formaId),
      tipo: 'FORMA_PAGAMENTO',
      refId: formaId,
      nome,
      config,
      automatico: true,
    });
  },
};

const etapaManual: EtapaDoCheckout = {
  id: 'manual@2',
  ordem: 400,
  executar(estado, entrada) {
    return aplicarAjusteGlobal(estado, entrada, {
      chave: chaveDoAjusteV2('MANUAL', null),
      tipo: 'MANUAL',
      refId: null,
      nome: 'Desconto manual',
      config: entrada.descontoManual,
      automatico: false,
    });
  },
};

/**
 * A composição do motor `checkout@2`, na ordem da D-31. Não é um registro aberto às extensões: um motor tem a
 * composição congelada (D-73), e uma etapa nova entra num motor novo, sem mudar o cálculo das vendas que já existem.
 */
export function criarEtapasDoCheckoutV2(): Registro<EtapaDoCheckout> {
  return criarRegistro<EtapaDoCheckout>('vendas.etapasDoCheckout')
    .registrar(etapaPromocoes.id, etapaPromocoes)
    .registrar(etapaDescontoRegra.id, etapaDescontoRegra)
    .registrar(etapaFormaPagamento.id, etapaFormaPagamento)
    .registrar(etapaManual.id, etapaManual);
}

export const ETAPAS_CHECKOUT_V2 = criarEtapasDoCheckoutV2().congelar();

/** Estado inicial da cascata para uma lista de itens. */
export function estadoInicialDaCascata(itens: readonly ItemDoCarrinho[]): EstadoDaCascata {
  const subtotais = itens.map(subtotalDoItem);
  return {
    itens,
    restantePorItem: subtotais,
    alocadoPorItem: itens.map(() => ZERO),
    ajustes: [],
  };
}
