// Registros de vendas (F2-T14, F7-T01; D-63, D-73; plano §4.8; E-06, E-07 e E-08 preparadas): status da venda
// (máquina de estados), canais e motores de checkout.
import { criarRegistro, type Registro } from '@plataforma/registros/registro';
import { calcularCheckoutV1, VERSAO_CHECKOUT_V1 } from './checkout/checkoutV1';
import { calcularCheckoutV2, VERSAO_CHECKOUT_V2 } from './checkout/checkoutV2';

export interface StatusDaVenda {
  readonly rotulo: string;
  /** O estado consome estoque? (uma venda ativa sim; um orçamento, E-07, não.) */
  readonly consomeEstoque: boolean;
  /** Para quais estados a venda pode ir. */
  readonly transicoes: readonly string[];
}

export function criarStatusDaVendaV1(): Registro<StatusDaVenda> {
  return criarRegistro<StatusDaVenda>('vendas.status')
    .registrar('ativa', { rotulo: 'Ativa', consomeEstoque: true, transicoes: ['cancelada'] })
    .registrar('cancelada', { rotulo: 'Cancelada', consomeEstoque: false, transicoes: [] });
}

export const STATUS_DA_VENDA = criarStatusDaVendaV1().congelar();

/** A venda pode ir de `de` para `para`? Estado desconhecido nunca transita. */
export const podeTransitar = (de: string, para: string, status: Registro<StatusDaVenda> = STATUS_DA_VENDA): boolean =>
  status.tem(para) && (status.obter(de)?.transicoes.includes(para) ?? false);

export interface CanalDeVenda {
  readonly rotulo: string;
}

export function criarCanaisV1(): Registro<CanalDeVenda> {
  return criarRegistro<CanalDeVenda>('vendas.canais').registrar('pdv', { rotulo: 'PDV' });
}

export const CANAIS = criarCanaisV1().congelar();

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

export const criarMotoresV1 = criarMotoresV2;

export const MOTORES = criarMotoresV2().congelar();

/** O motor da venda; venda sem `versaoMotor` (as antigas) usa o `checkout@1`. */
export const motorDaVenda = (
  versaoMotor: string | null | undefined,
  motores: Registro<MotorDeCheckout> = MOTORES,
): MotorDeCheckout => motores.exigir(versaoMotor || VERSAO_CHECKOUT_V1);
