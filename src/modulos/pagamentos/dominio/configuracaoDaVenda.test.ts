// A configuração das formas que a venda usa (F13-T05; D-97, B): das formas gravadas, sem o formato de tela de hoje. Os
// cenários são os do caminho pelo formato de tela que o PDV usava: sem documento, as 4 formas desligadas; as que faltam
// no documento, desligadas; cada ajuste ligado só com a chave e o valor maior que zero. A comparação com o conversor v1
// foi com ele para `scripts/migrations/lib/v1/pagamentos.test.ts` (F13-T07).
import { describe, expect, it } from 'vitest';

import { configDeTeste, formasGravadas, pct, reais } from '../../../../tests/suporte/entidades';
import { configDePagamentosDasFormas } from './configuracao';
import { criarFormasV1 } from './formas';

/** As formas do módulo, congeladas como o app as monta (F14-T02.b). */
const FORMAS_V1 = criarFormasV1().congelar();

describe('configDePagamentosDasFormas', () => {
  it('sem documento, as 4 formas desligadas (o padrão de hoje)', () => {
    expect(configDePagamentosDasFormas(null, FORMAS_V1)).toEqual(configDeTeste());
    expect(Object.keys(configDePagamentosDasFormas(null, FORMAS_V1))).toEqual(FORMAS_V1.chaves());
  });

  it('com documento: as gravadas como estão, as que faltam desligadas; ligado só com valor maior que zero', () => {
    const config = configDePagamentosDasFormas(
      formasGravadas({
        pix: { desconto: { ativo: true, ajuste: reais(2.5) } },
        debito: { taxa: { ativo: true, ajuste: pct(0) }, desconto: { ativo: false, ajuste: pct(3) } },
        credito: { taxa: { ativo: true, ajuste: pct(3.49) } },
      }),
      FORMAS_V1,
    );
    expect(config).toEqual(
      configDeTeste({
        pix: { desconto: { ativo: true, ajuste: reais(2.5) } },
        debito: { taxa: { ativo: false, ajuste: pct(0) }, desconto: { ativo: false, ajuste: pct(3) } },
        credito: { taxa: { ativo: true, ajuste: pct(3.49) } },
      }),
    );
  });

  it('as formas do registro dado (uma forma nova entra desligada)', () => {
    const registro = criarFormasV1().registrar('vale', FORMAS_V1.exigir('pix'));
    expect(Object.keys(configDePagamentosDasFormas(null, registro))).toEqual([...FORMAS_V1.chaves(), 'vale']);
  });
});
