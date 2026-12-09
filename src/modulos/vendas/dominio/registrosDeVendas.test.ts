import { describe, expect, it } from 'vitest';
import { conferirContrato } from '@plataforma/registros/registro';
import { configDePagamentosDeLegado } from '@modulos/pagamentos/publico/dominio';
import { CAMPO_INICIAL } from './checkout/campoDeDesconto';
import { calcularCheckoutV1 } from './checkout/checkoutV1';
import {
  CANAIS,
  criarMotoresV1,
  criarStatusDaVendaV1,
  MOTORES,
  motorDaVenda,
  podeTransitar,
  STATUS_DA_VENDA,
  type StatusDaVenda,
} from './registrosDeVendas';

const transicoesConhecidas = (status: typeof STATUS_DA_VENDA) => (chave: string, s: StatusDaVenda) =>
  s.transicoes.every((t) => status.tem(t)) ? null : `${chave}: transição para estado desconhecido`;

describe('registros de vendas (D-63; E-06, E-07, E-08 preparadas)', () => {
  it('status de hoje: ativa → cancelada; cancelada é final e não consome estoque', () => {
    expect(STATUS_DA_VENDA.chaves()).toEqual(['ativa', 'cancelada']);
    expect(conferirContrato(STATUS_DA_VENDA, [transicoesConhecidas(STATUS_DA_VENDA)])).toEqual([]);
    expect(podeTransitar('ativa', 'cancelada')).toBe(true);
    expect(podeTransitar('cancelada', 'ativa')).toBe(false);
    expect(podeTransitar('orcamento', 'ativa')).toBe(false);
    expect(STATUS_DA_VENDA.exigir('cancelada').consomeEstoque).toBe(false);
  });

  it('um status novo entra pelo registro (orçamento, E-07), e o contrato pega transição solta', () => {
    const status = criarStatusDaVendaV1().registrar('orcamento', {
      rotulo: 'Orçamento',
      consomeEstoque: false,
      transicoes: ['ativa', 'arquivado'],
    });
    expect(podeTransitar('orcamento', 'ativa', status)).toBe(true);
    expect(podeTransitar('orcamento', 'arquivado', status)).toBe(false);
    expect(conferirContrato(status, [transicoesConhecidas(status)])).toEqual([
      'orcamento: orcamento: transição para estado desconhecido',
    ]);
  });

  it('canal pdv e motores: venda sem versão usa o checkout@1, que é o mesmo cálculo', () => {
    expect(CANAIS.chaves()).toEqual(['pdv']);
    expect(MOTORES.chaves()).toEqual(['checkout@1']);
    expect(motorDaVenda(undefined).calcular).toBe(calcularCheckoutV1);
    expect(
      motorDaVenda('checkout@1').calcular(
        [],
        {
          origemId: null,
          regra: null,
          promocoes: [],
          pagamentos: configDePagamentosDeLegado({}),
          formaId: 'pix',
        },
        CAMPO_INICIAL,
      ).totalCentavos,
    ).toBe(0);
    expect(() => motorDaVenda('checkout@9')).toThrow(/checkout@9/);
    expect(() => criarMotoresV1().registrar('checkout@1', { calcular: calcularCheckoutV1 })).toThrow(/chave repetida/);
  });
});
