import { describe, expect, it } from 'vitest';
import { bp, centavos } from '@plataforma/dominio/dinheiro';
import { conferirContrato } from '@plataforma/registros/registro';
import {
  ajusteLigado,
  configDePagamentosDeDocumentoV2,
  configDePagamentosDeLegado,
  descontoDaForma,
  normalizarFormasV1,
  taxaDaForma,
  textoDoAjusteV1,
} from './configuracao';
import { criarFormasV1, FORMAS_V1, rotuloDaForma, type FormaDePagamento } from './formas';
import { criarInicializadorDePagamentos, INICIALIZADOR_DE_PAGAMENTOS } from './inicializacao';

const desligado = { ativo: false, tipo: 'pct', valor: 0 };

describe('formas de pagamento (PDVVEN-18)', () => {
  it('as 4 de hoje, na ordem das telas, com os rótulos curtos e completos', () => {
    expect(FORMAS_V1.chaves()).toEqual(['pix', 'dinheiro', 'debito', 'credito']);
    expect(FORMAS_V1.exigir('debito')).toMatchObject({
      rotulo: 'Débito',
      rotuloCompleto: 'Cartão de Débito',
      cor: 'var(--cor-forma-debito)',
    });
    expect(FORMAS_V1.congelado).toBe(true);
    expect(rotuloDaForma('debito')).toBe('Débito');
    expect(rotuloDaForma('credito')).toBe('Crédito');
    expect(rotuloDaForma('fiado')).toBe('fiado');
  });

  it('contrato: rótulos e cor preenchidos', () => {
    const regras = [
      (_: string, f: FormaDePagamento) => (f.rotulo && f.rotuloCompleto ? null : 'sem rótulo'),
      (_: string, f: FormaDePagamento) => (/^var\(--cor-forma-[a-z]+\)$/.test(f.cor) ? null : 'cor inválida'),
    ];
    expect(conferirContrato(FORMAS_V1, regras)).toEqual([]);
    const fiado = criarFormasV1().registrar('fiado', { ...FORMAS_V1.exigir('pix'), rotulo: '', cor: 'x' });
    expect(conferirContrato(fiado, regras)).toEqual(['fiado: sem rótulo', 'fiado: cor inválida']);
  });
});

describe('normalizarFormasV1 (M5, REGRA-32)', () => {
  it('formato novo, antigo, parcial e ausente', () => {
    const doc = {
      pix: { taxa: { ativo: true, tipo: 'pct', valor: 1 }, desconto: { ativo: true, tipo: 'pct', valor: 10 } },
      dinheiro: { ativo: true, tipo: 'val', valor: 2 },
      debito: { taxa: { ativo: true, tipo: 'val', valor: 0.5 } },
      credito: {},
    };
    expect(normalizarFormasV1(doc)).toEqual({
      pix: doc.pix,
      dinheiro: { taxa: desligado, desconto: { ativo: true, tipo: 'val', valor: 2 } },
      debito: { taxa: { ativo: true, tipo: 'val', valor: 0.5 }, desconto: desligado },
      credito: { taxa: desligado, desconto: desligado },
    });
  });

  it('formato antigo com campos vazios e documento ausente', () => {
    expect(normalizarFormasV1({ pix: { valor: 0 } }).pix?.desconto).toEqual({ ativo: false, tipo: 'pct', valor: 0 });
    expect(normalizarFormasV1(null).credito).toEqual({ taxa: desligado, desconto: desligado });
  });
});

describe('cálculo', () => {
  const config = configDePagamentosDeLegado({
    pix: { desconto: { ativo: true, tipo: 'pct', valor: 10 }, taxa: { ativo: true, tipo: 'pct', valor: 1.25 } },
    dinheiro: { ativo: true, tipo: 'val', valor: 5 },
    debito: { taxa: { ativo: true, tipo: 'val', valor: 0.5 }, desconto: { ativo: true, tipo: 'pct', valor: 0 } },
    credito: { taxa: { ativo: false, tipo: 'pct', valor: 3 }, desconto: { ativo: true, tipo: 'val', valor: '2' } },
  });

  it('desconto da forma (PDVVEN-12): % arredondado, R$ até a base, desligado ou zerado → 0', () => {
    expect(descontoDaForma(config, 'pix', centavos(1005))).toBe(101);
    expect(descontoDaForma(config, 'dinheiro', centavos(300))).toBe(300);
    expect(descontoDaForma(config, 'dinheiro', centavos(1000))).toBe(500);
    expect(descontoDaForma(config, 'debito', centavos(1000))).toBe(0);
    expect(descontoDaForma(config, 'credito', centavos(1000))).toBe(200);
    expect(descontoDaForma(config, 'fiado', centavos(1000))).toBe(0);
  });

  it('taxa da forma (PDVVEN-20): % do total ou fixa, sem teto; desligada → 0', () => {
    expect(taxaDaForma(config, 'pix', centavos(1000))).toBe(13);
    expect(taxaDaForma(config, 'debito', centavos(10))).toBe(50);
    expect(taxaDaForma(config, 'credito', centavos(1000))).toBe(0);
  });

  it('ajuste ligado e o texto do PDV', () => {
    expect(ajusteLigado(config, 'pix', 'taxa')).toEqual({ modo: 'percentual', bp: 125 });
    expect(ajusteLigado(config, 'credito', 'taxa')).toBeNull();
    expect(textoDoAjusteV1({ modo: 'percentual', bp: bp(1250) })).toBe('12.5%');
    expect(textoDoAjusteV1({ modo: 'percentual', bp: bp(1000) }, true)).toBe('-10%');
    expect(textoDoAjusteV1({ modo: 'valor', centavos: centavos(200) })).toBe('R$ 2');
    expect(textoDoAjusteV1({ modo: 'valor', centavos: centavos(250) }, true)).toBe('-R$2.5');
  });
});

describe('inicializador de pagamentos (D-73)', () => {
  it('loja nova: todas as formas registradas, sem taxa nem desconto', () => {
    expect(INICIALIZADOR_DE_PAGAMENTOS).toMatchObject({ modulo: 'pagamentos', escopo: 'loja' });
    const [doc] = INICIALIZADOR_DE_PAGAMENTOS.criar({ empresaId: 'e1', lojaId: 'l1' });
    expect(doc).toMatchObject({ colecao: 'Configuracoes', id: 'formasPagamento' });
    expect(Object.keys(doc?.dados ?? {})).toEqual(['pix', 'dinheiro', 'debito', 'credito']);
    expect(doc?.dados['pix']).toEqual({ taxa: desligado, desconto: desligado });
    const comFiado = criarFormasV1().registrar('fiado', FORMAS_V1.exigir('pix'));
    expect(Object.keys(criarInicializadorDePagamentos(comFiado).criar({ empresaId: 'e1' })[0]?.dados ?? {})).toContain(
      'fiado',
    );
  });
});

describe('configDePagamentosDeDocumentoV2', () => {
  it('converte metodos v2 (bp, centavos e habilitado)', () => {
    const cfg = configDePagamentosDeDocumentoV2({
      metodos: {
        pix: {
          habilitado: true,
          taxa: { ativo: false, modo: 'percentual', bp: 0 },
          desconto: { ativo: true, modo: 'percentual', bp: 1000 },
        },
        debito: {
          habilitado: true,
          taxa: { ativo: true, modo: 'valor', centavos: 50 },
          desconto: { ativo: false, modo: 'valor', centavos: 0 },
        },
        credito: {
          habilitado: false,
          taxa: { ativo: true, modo: 'percentual', bp: 300 },
          desconto: { ativo: true, modo: 'valor', centavos: 100 },
        },
      },
    });
    expect(descontoDaForma(cfg, 'pix', centavos(1000))).toBe(100);
    expect(taxaDaForma(cfg, 'debito', centavos(1000))).toBe(50);
    expect(taxaDaForma(cfg, 'credito', centavos(1000))).toBe(0);
    expect(taxaDaForma(configDePagamentosDeDocumentoV2(null), 'pix', centavos(1000))).toBe(0);
  });
});
