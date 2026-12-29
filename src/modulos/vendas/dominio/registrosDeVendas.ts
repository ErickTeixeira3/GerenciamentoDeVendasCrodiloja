// Registros de vendas (F2-T14, F7-T01; D-63, D-73; plano §4.8; E-06, E-07 e E-08 preparadas): status da venda
// (máquina de estados), canais e motores de checkout. Desde a F14-T06 (AF-52), o status diz também se a venda pode
// ser editada, e a edição consulta o registro em vez de recusar só a `cancelada`.
import type { TipoDeProduto } from '@modulos/catalogo/publico/dominio';
import type { PoliticaDeSaidaDeLote } from '@modulos/estoque/publico/dominio';
import type { FormasDePagamento } from '@modulos/pagamentos/publico/dominio';
import type { ElosDePreco } from '@modulos/precificacao/publico/dominio';
import type { EstrategiasDePromocao } from '@modulos/promocoes/publico/dominio';
import { criarRegistro, type Registro } from '@plataforma/registros/registro';
import { calcularCheckoutV1, VERSAO_CHECKOUT_V1 } from './checkout/checkoutV1';
import { calcularCheckoutV2, VERSAO_CHECKOUT_V2 } from './checkout/checkoutV2';

export interface StatusDaVenda {
  readonly rotulo: string;
  /** O estado consome estoque? (uma venda ativa sim; um orçamento, E-07, não.) */
  readonly consomeEstoque: boolean;
  /** Para quais estados a venda pode ir. */
  readonly transicoes: readonly string[];
  /** Por que a venda neste estado não pode ser editada (o código do erro), ou `null` se pode (E-06). */
  readonly recusaDaEdicao: string | null;
}

export function criarStatusDaVendaV1(): Registro<StatusDaVenda> {
  return criarRegistro<StatusDaVenda>('vendas.status')
    .registrar('ativa', { rotulo: 'Ativa', consomeEstoque: true, transicoes: ['cancelada'], recusaDaEdicao: null })
    .registrar('cancelada', {
      rotulo: 'Cancelada',
      consomeEstoque: false,
      transicoes: [],
      recusaDaEdicao: 'vendas.canceladaNaoEdita',
    });
}

/** A venda pode ir de `de` para `para`? Estado desconhecido nunca transita. */
export const podeTransitar = (de: string, para: string, status: Registro<StatusDaVenda>): boolean =>
  status.tem(para) && (status.obter(de)?.transicoes.includes(para) ?? false);

/** Por que a venda neste estado não pode ser editada, ou `null`. Estado desconhecido nunca é editado (AF-52). */
export const recusaDaEdicao = (status: string, registro: Registro<StatusDaVenda>): string | null => {
  const definido = registro.obter(status);
  return definido ? definido.recusaDaEdicao : 'vendas.statusDesconhecido';
};

export interface CanalDeVenda {
  readonly rotulo: string;
}

export function criarCanaisV1(): Registro<CanalDeVenda> {
  return criarRegistro<CanalDeVenda>('vendas.canais').registrar('pdv', { rotulo: 'PDV' });
}

/**
 * Motor de checkout: cada versão é congelada (plano §5.6). A venda guarda `versaoMotor`, e o registro escolhe o cálculo
 * certo para exibir e editar cada venda. O `checkout@2` (F7-T01) entra como entrada nova, sem mudar o `checkout@1`.
 */
export type MotorDeCheckout =
  | { readonly versao: typeof VERSAO_CHECKOUT_V1; readonly calcular: typeof calcularCheckoutV1 }
  | { readonly versao: typeof VERSAO_CHECKOUT_V2; readonly calcular: typeof calcularCheckoutV2 };

export function criarMotoresV2(): Registro<MotorDeCheckout> {
  return criarRegistro<MotorDeCheckout>('vendas.motores')
    .registrar(VERSAO_CHECKOUT_V1, { versao: VERSAO_CHECKOUT_V1, calcular: calcularCheckoutV1 })
    .registrar(VERSAO_CHECKOUT_V2, { versao: VERSAO_CHECKOUT_V2, calcular: calcularCheckoutV2 });
}

/** O motor da venda; venda sem `versaoMotor` (as antigas) usa o `checkout@1`. */
export const motorDaVenda = (
  versaoMotor: string | null | undefined,
  motores: Registro<MotorDeCheckout>,
): MotorDeCheckout => motores.exigir(versaoMotor || VERSAO_CHECKOUT_V1);

/**
 * Os registros que a venda usa, montados na raiz de composição (F14-T02.b; plano §4.8; D-73): o `app/` cria cada um
 * com as entradas do módulo dono, abre-os às extensões e os congela, e a venda os recebe por parâmetro. As etapas da
 * cascata ficam fora: cada motor tem a composição congelada.
 */
export interface RegistrosDaVenda {
  readonly tiposDeProduto: Registro<TipoDeProduto>;
  readonly politicasDeLote: Registro<PoliticaDeSaidaDeLote>;
  readonly formasDePagamento: FormasDePagamento;
  readonly elosDePreco: ElosDePreco;
  readonly estrategiasDePromocao: EstrategiasDePromocao;
  readonly motoresDeCheckout: Registro<MotorDeCheckout>;
  readonly statusDaVenda: Registro<StatusDaVenda>;
}
