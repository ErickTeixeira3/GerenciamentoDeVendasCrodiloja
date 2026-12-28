// A configuração das formas no formato v1 (F2-T05; M5, REGRA-32; F13-T07: os casos vieram de
// `src/modulos/pagamentos/dominio/pagamentos.test.ts` e `configuracaoDaVenda.test.ts`, com o código, D-97, C).
import { describe, expect, it } from 'vitest';

import { configDeTeste, formasGravadas, pct, reais } from '../../../../tests/suporte/entidades';
import { configDePagamentosDasFormas } from '@modulos/pagamentos/publico/dominio';
import { REGISTROS } from '../../../../tests/suporte/registros';
import { configDePagamentosDeLegado, normalizarFormasV1 } from './pagamentos';

const desligado = { ativo: false, tipo: 'pct', valor: 0 };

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

describe('configDePagamentosDeLegado', () => {
  it('o documento misturado de hoje → a configuração da venda: ligado só com a chave e o valor maior que zero', () => {
    expect(
      configDePagamentosDeLegado({
        pix: { desconto: { ativo: true, tipo: 'pct', valor: 10 }, taxa: { ativo: true, tipo: 'pct', valor: 1.25 } },
        dinheiro: { ativo: true, tipo: 'val', valor: 5 },
        debito: { taxa: { ativo: true, tipo: 'val', valor: 0.5 }, desconto: { ativo: true, tipo: 'pct', valor: 0 } },
        credito: { taxa: { ativo: false, tipo: 'pct', valor: 3 }, desconto: { ativo: true, tipo: 'val', valor: '2' } },
      }),
    ).toEqual(
      configDeTeste({
        pix: { taxa: { ativo: true, ajuste: pct(1.25) }, desconto: { ativo: true, ajuste: pct(10) } },
        dinheiro: { desconto: { ativo: true, ajuste: reais(5) } },
        debito: { taxa: { ativo: true, ajuste: reais(0.5) } },
        credito: { taxa: { ativo: false, ajuste: pct(3) }, desconto: { ativo: true, ajuste: reais(2) } },
      }),
    );
    expect(configDePagamentosDeLegado({})).toEqual(configDeTeste());
  });

  it('o mesmo que as formas gravadas dão à venda (`configDePagamentosDasFormas`), para as formas da tela de hoje', () => {
    const daTela = {
      pix: { taxa: { ativo: false, tipo: 'pct', valor: 0 }, desconto: { ativo: true, tipo: 'val', valor: 2.5 } },
      credito: { taxa: { ativo: true, tipo: 'pct', valor: 3.49 }, desconto: { ativo: true, tipo: 'val', valor: 0 } },
    };
    const gravadas = formasGravadas({
      pix: { desconto: { ativo: true, ajuste: reais(2.5) } },
      credito: { taxa: { ativo: true, ajuste: pct(3.49) }, desconto: { ativo: true, ajuste: reais(0) } },
    });
    expect(configDePagamentosDasFormas(gravadas, REGISTROS.formasDePagamento)).toEqual(
      configDePagamentosDeLegado(daTela),
    );
  });
});
