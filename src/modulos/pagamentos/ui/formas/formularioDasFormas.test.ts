// O formulário das formas (F13-T04; REGRA-30 a REGRA-33; D-97, B): das entidades ao que a aba edita e de volta, com o
// mesmo resultado do caminho v1 que a aba usava ao abrir e ao gravar. A abertura, comparada com o conversor da tela na
// F13-T04 (R-0216), ficou com os valores que ele dava (F13-T05); a gravação, comparada com o conversor v1 até a
// F13-T07, ficou com os valores que ele dava (o conversor foi para `scripts/migrations/lib/v1/pagamentos.ts`).
import { describe, expect, it } from 'vitest';

import { configDeTeste, formasGravadas, pct, reais } from '../../../../../tests/suporte/entidades';
import { formasDigitadas, formasParaGravar, type FormasDigitadas } from './formularioDasFormas';
import { REGISTROS } from '../../../../../tests/suporte/registros';

const GRAVADAS = formasGravadas({
  pix: { desconto: { ativo: true, ajuste: pct(12.5) } },
  debito: { taxa: { ativo: true, ajuste: reais(1.5) }, desconto: { ativo: false, ajuste: reais(0.05) } },
});

const NADA = { ativo: false, tipo: 'pct', valor: 0 };

describe('formulário das formas', () => {
  it('ao abrir, o mesmo que o caminho v1: sem documento, as 4 desligadas; as que faltam, desligadas', () => {
    const desligada = { taxa: NADA, desconto: NADA };
    expect(formasDigitadas(null, REGISTROS.formasDePagamento)).toEqual({
      pix: desligada,
      dinheiro: desligada,
      debito: desligada,
      credito: desligada,
    });
    expect(formasDigitadas(GRAVADAS, REGISTROS.formasDePagamento)).toMatchObject({
      pix: { taxa: NADA, desconto: { ativo: true, tipo: 'pct', valor: 12.5 } },
      dinheiro: desligada,
      credito: desligada,
    });
    expect(formasDigitadas(GRAVADAS, REGISTROS.formasDePagamento)['debito']).toEqual({
      taxa: { ativo: true, tipo: 'val', valor: 1.5 },
      desconto: { ativo: false, tipo: 'val', valor: 0.05 },
    });
  });

  it('ao gravar, o mesmo que o caminho v1: ligado só com valor maior que zero, em centavos e bp', () => {
    const digitadas: FormasDigitadas = {
      ...formasDigitadas(GRAVADAS, REGISTROS.formasDePagamento),
      credito: { taxa: { ativo: true, tipo: 'pct', valor: 3.49 }, desconto: { ativo: true, tipo: 'val', valor: 0 } },
    };
    const config = formasParaGravar(digitadas, REGISTROS.formasDePagamento);
    expect(config).toEqual(
      configDeTeste({
        pix: { desconto: { ativo: true, ajuste: pct(12.5) } },
        debito: { taxa: { ativo: true, ajuste: reais(1.5) }, desconto: { ativo: false, ajuste: reais(0.05) } },
        credito: { taxa: { ativo: true, ajuste: pct(3.49) }, desconto: { ativo: false, ajuste: reais(0) } },
      }),
    );
    expect(config['credito']).toEqual({
      taxa: { ativo: true, ajuste: pct(3.49) },
      desconto: { ativo: false, ajuste: reais(0) },
    });
    expect(config['pix']).toEqual({
      taxa: { ativo: false, ajuste: pct(0) },
      desconto: { ativo: true, ajuste: pct(12.5) },
    });
    expect(formasParaGravar({}, REGISTROS.formasDePagamento)).toEqual(configDeTeste());
  });
});
