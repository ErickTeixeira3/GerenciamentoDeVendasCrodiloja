// O formulário das formas (F13-T04; REGRA-30 a REGRA-33; D-97, B): das entidades ao que a aba edita e de volta, com o
// mesmo resultado do caminho v1 que a aba usava (`formasParaTelaV1` + `normalizarFormasV1` ao abrir e
// `configDePagamentosDeLegado` ao gravar). O `formasParaTelaV1` saiu com o PDV (F13-T05): a abertura, comparada com
// ele na F13-T04 (R-0216), ficou com os valores que ele dava.
import { describe, expect, it } from 'vitest';

import { formasGravadas, pct, reais } from '../../../../../tests/suporte/entidades';
import { configDePagamentosDeLegado } from '../../dominio/configuracao';
import { formasDigitadas, formasParaGravar, type FormasDigitadas } from './formularioDasFormas';

const GRAVADAS = formasGravadas({
  pix: { desconto: { ativo: true, ajuste: pct(12.5) } },
  debito: { taxa: { ativo: true, ajuste: reais(1.5) }, desconto: { ativo: false, ajuste: reais(0.05) } },
});

const NADA = { ativo: false, tipo: 'pct', valor: 0 };

describe('formulário das formas', () => {
  it('ao abrir, o mesmo que o caminho v1: sem documento, as 4 desligadas; as que faltam, desligadas', () => {
    const desligada = { taxa: NADA, desconto: NADA };
    expect(formasDigitadas(null)).toEqual({
      pix: desligada,
      dinheiro: desligada,
      debito: desligada,
      credito: desligada,
    });
    expect(formasDigitadas(GRAVADAS)).toMatchObject({
      pix: { taxa: NADA, desconto: { ativo: true, tipo: 'pct', valor: 12.5 } },
      dinheiro: desligada,
      credito: desligada,
    });
    expect(formasDigitadas(GRAVADAS)['debito']).toEqual({
      taxa: { ativo: true, tipo: 'val', valor: 1.5 },
      desconto: { ativo: false, tipo: 'val', valor: 0.05 },
    });
  });

  it('ao gravar, o mesmo que o caminho v1: ligado só com valor maior que zero, em centavos e bp', () => {
    const digitadas: FormasDigitadas = {
      ...formasDigitadas(GRAVADAS),
      credito: { taxa: { ativo: true, tipo: 'pct', valor: 3.49 }, desconto: { ativo: true, tipo: 'val', valor: 0 } },
    };
    const config = formasParaGravar(digitadas);
    expect(config).toEqual(configDePagamentosDeLegado(digitadas));
    expect(config['credito']).toEqual({
      taxa: { ativo: true, ajuste: pct(3.49) },
      desconto: { ativo: false, ajuste: reais(0) },
    });
    expect(config['pix']).toEqual({
      taxa: { ativo: false, ajuste: pct(0) },
      desconto: { ativo: true, ajuste: pct(12.5) },
    });
    expect(formasParaGravar({})).toEqual(configDePagamentosDeLegado({}));
  });
});
