import { describe, expect, it } from 'vitest';
import { centavos } from '@plataforma/dominio/dinheiro';
import { conferirContrato } from '@plataforma/registros/registro';
import { configDeTeste } from '../../../../tests/suporte/entidades';
import type { CampoDeDesconto } from './checkout/campoDeDesconto';
import { calcularCheckoutV1, VERSAO_CHECKOUT_V1 } from './checkout/checkoutV1';
import { calcularCheckoutV2, VERSAO_CHECKOUT_V2 } from './checkout/checkoutV2';
import { REGISTROS_DO_CHECKOUT } from '../../../../tests/suporte/registros';
import {
  criarCanaisV1,
  criarMotoresV2,
  criarStatusDaVendaV1,
  motorDaVenda,
  podeTransitar,
  recusaDaEdicao,
  type StatusDaVenda,
} from './registrosDeVendas';

/** Os registros do módulo, congelados como o app os monta (F14-T02.b). */
const STATUS_DA_VENDA = criarStatusDaVendaV1().congelar();
const CANAIS = criarCanaisV1().congelar();
const MOTORES = criarMotoresV2().congelar();

const transicoesConhecidas = (status: typeof STATUS_DA_VENDA) => (chave: string, s: StatusDaVenda) =>
  s.transicoes.every((t) => status.tem(t)) ? null : `${chave}: transição para estado desconhecido`;

const CAMPO_SEM_EDICAO: CampoDeDesconto = {
  entrada: { modo: 'valor', centavos: centavos(0) },
  editado: false,
  automaticoAnterior: centavos(0),
  modo: 'AUTO',
};

describe('registros de vendas (D-63; E-06, E-07, E-08 preparadas)', () => {
  it('status de hoje: ativa → cancelada; cancelada é final e não consome estoque', () => {
    expect(STATUS_DA_VENDA.chaves()).toEqual(['ativa', 'cancelada']);
    expect(conferirContrato(STATUS_DA_VENDA, [transicoesConhecidas(STATUS_DA_VENDA)])).toEqual([]);
    expect(podeTransitar('ativa', 'cancelada', STATUS_DA_VENDA)).toBe(true);
    expect(podeTransitar('cancelada', 'ativa', STATUS_DA_VENDA)).toBe(false);
    expect(podeTransitar('orcamento', 'ativa', STATUS_DA_VENDA)).toBe(false);
    expect(STATUS_DA_VENDA.exigir('cancelada').consomeEstoque).toBe(false);
  });

  it('o status diz se a venda pode ser editada; estado desconhecido nunca é editado (F14-T06, AF-52, E-06)', () => {
    expect(recusaDaEdicao('ativa', STATUS_DA_VENDA)).toBeNull();
    expect(recusaDaEdicao('cancelada', STATUS_DA_VENDA)).toBe('vendas.canceladaNaoEdita');
    expect(recusaDaEdicao('devolvida', STATUS_DA_VENDA)).toBe('vendas.statusDesconhecido');
  });

  it('um status novo entra pelo registro (orçamento, E-07), e o contrato pega transição solta', () => {
    const status = criarStatusDaVendaV1().registrar('orcamento', {
      rotulo: 'Orçamento',
      consomeEstoque: false,
      transicoes: ['ativa', 'arquivado'],
      recusaDaEdicao: null,
    });
    expect(podeTransitar('orcamento', 'ativa', status)).toBe(true);
    expect(podeTransitar('orcamento', 'arquivado', status)).toBe(false);
    expect(conferirContrato(status, [transicoesConhecidas(status)])).toEqual([
      'orcamento: orcamento: transição para estado desconhecido',
    ]);
  });

  it('canal pdv e motores: venda sem versão usa checkout@1; checkout@2 está registrado', () => {
    expect(CANAIS.chaves()).toEqual(['pdv']);
    expect(MOTORES.chaves()).toEqual(['checkout@1', 'checkout@2']);
    const m1 = motorDaVenda(undefined, MOTORES);
    expect(m1.versao).toBe('checkout@1');
    expect(m1.calcular).toBe(calcularCheckoutV1);
    if (m1.versao !== 'checkout@1') throw new Error('Esperado checkout@1');
    expect(
      m1.calcular(
        [],
        {
          origemId: null,
          regra: null,
          promocoes: [],
          pagamentos: configDeTeste(),
          formaId: 'pix',
        },
        CAMPO_SEM_EDICAO,
      ).totalCentavos,
    ).toBe(0);
    const m2 = motorDaVenda(VERSAO_CHECKOUT_V2, MOTORES);
    expect(m2.versao).toBe('checkout@2');
    expect(m2.calcular).toBe(calcularCheckoutV2);
    if (m2.versao !== 'checkout@2') throw new Error('Esperado checkout@2');
    expect(
      m2.calcular([], {
        ...REGISTROS_DO_CHECKOUT,
        contexto: {
          origemId: null,
          regra: null,
          promocoes: [],
          pagamentos: configDeTeste(),
          formaId: 'pix',
        },
        descontoManual: null,
        descontosDesligados: [],
      }).totalCentavos,
    ).toBe(0);
    expect(() => motorDaVenda('checkout@9', MOTORES)).toThrow(/checkout@9/);
    expect(() =>
      criarMotoresV2().registrar('checkout@1', { versao: VERSAO_CHECKOUT_V1, calcular: calcularCheckoutV1 }),
    ).toThrow(/chave repetida/);
  });
});
