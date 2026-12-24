// A configuração das formas que a venda usa (F13-T05; D-97, B): das formas gravadas, sem o formato de tela v1. Os
// cenários são os do `formasParaTelaV1` + `configDePagamentosDeLegado` que o PDV usava (o caso das formas do
// `src/app/listasDaTelaV1.test.ts`, que saiu com a lista): sem documento, as 4 formas desligadas; as que faltam no
// documento, desligadas; cada ajuste ligado só com a chave e o valor maior que zero.
import { describe, expect, it } from 'vitest';

import { configDeTeste, formasGravadas, pct, reais } from '../../../../tests/suporte/entidades';
import { configDePagamentosDasFormas, configDePagamentosDeLegado } from './configuracao';
import { criarFormasV1, FORMAS_V1 } from './formas';

describe('configDePagamentosDasFormas', () => {
  it('sem documento, as 4 formas desligadas (o padrão de hoje)', () => {
    expect(configDePagamentosDasFormas(null)).toEqual(configDeTeste());
    expect(Object.keys(configDePagamentosDasFormas(null))).toEqual(FORMAS_V1.chaves());
  });

  it('com documento: as gravadas como estão, as que faltam desligadas; ligado só com valor maior que zero', () => {
    const config = configDePagamentosDasFormas(
      formasGravadas({
        pix: { desconto: { ativo: true, ajuste: reais(2.5) } },
        debito: { taxa: { ativo: true, ajuste: pct(0) }, desconto: { ativo: false, ajuste: pct(3) } },
        credito: { taxa: { ativo: true, ajuste: pct(3.49) } },
      }),
    );
    expect(config).toEqual(
      configDeTeste({
        pix: { desconto: { ativo: true, ajuste: reais(2.5) } },
        debito: { taxa: { ativo: false, ajuste: pct(0) }, desconto: { ativo: false, ajuste: pct(3) } },
        credito: { taxa: { ativo: true, ajuste: pct(3.49) } },
      }),
    );
  });

  it('o mesmo que o caminho v1 que o PDV usava, para as formas da tela de hoje', () => {
    const daTela = {
      pix: { taxa: { ativo: false, tipo: 'pct', valor: 0 }, desconto: { ativo: true, tipo: 'val', valor: 2.5 } },
      credito: { taxa: { ativo: true, tipo: 'pct', valor: 3.49 }, desconto: { ativo: true, tipo: 'val', valor: 0 } },
    };
    const gravadas = formasGravadas({
      pix: { desconto: { ativo: true, ajuste: reais(2.5) } },
      credito: { taxa: { ativo: true, ajuste: pct(3.49) }, desconto: { ativo: true, ajuste: reais(0) } },
    });
    expect(configDePagamentosDasFormas(gravadas)).toEqual(configDePagamentosDeLegado(daTela));
  });

  it('as formas do registro dado (uma forma nova entra desligada)', () => {
    const registro = criarFormasV1().registrar('vale', FORMAS_V1.exigir('pix'));
    expect(Object.keys(configDePagamentosDasFormas(null, registro))).toEqual([...FORMAS_V1.chaves(), 'vale']);
  });
});
