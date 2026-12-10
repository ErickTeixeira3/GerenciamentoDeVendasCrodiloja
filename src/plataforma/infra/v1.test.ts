import { describe, expect, it } from 'vitest';
import * as z from 'zod/mini';

import {
  autorV1,
  dataV1,
  entradaDeLogV1,
  idDeReferenciaV1,
  lerV1,
  nomeV1,
  NUMERO_V1,
  paraNumeroV1,
  TEXTO_V1,
} from './v1';

describe('formato v1: leitura', () => {
  it('números, textos e documentos que não são objeto', () => {
    expect([paraNumeroV1(2), paraNumeroV1('3'), paraNumeroV1('x'), paraNumeroV1(null)]).toEqual([2, 3, 0, 0]);
    const esquema = z.looseObject({ n: NUMERO_V1, t: TEXTO_V1 });
    expect(lerV1(esquema, { n: '4', t: 5, outro: 1 })).toEqual({ n: 4, t: '', outro: 1 });
    expect(lerV1(esquema, null)).toEqual({ n: 0, t: '' });
  });

  it('nome, Nome e padrão; referências como objeto ou texto', () => {
    expect([
      nomeV1({ nome: 'a', Nome: 'b' }, 'p'),
      nomeV1({ Nome: 'b' }, 'p'),
      nomeV1({}, 'p'),
      nomeV1({ nome: 7 }, 'p'),
    ]).toEqual(['a', 'b', 'p', '7']);
    expect([
      idDeReferenciaV1('c1'),
      idDeReferenciaV1({ id: 'c2' }),
      idDeReferenciaV1({ id: 3 }),
      idDeReferenciaV1(null),
    ]).toEqual(['c1', 'c2', '3', '']);
  });

  it('datas: Date, Timestamp, segundos, texto e inválidas', () => {
    const d = new Date('2026-12-10T10:00:00.000Z');
    expect(dataV1(d)).toBe(d);
    expect(dataV1({ toDate: () => d })).toEqual(d);
    expect(dataV1({ seconds: d.getTime() / 1000, nanoseconds: 5_000_000 })).toEqual(new Date(d.getTime() + 5));
    expect(dataV1({ seconds: 1 })).toEqual(new Date(1000));
    expect(dataV1('2026-12-10T10:00:00.000Z')).toEqual(d);
    expect([dataV1('ontem'), dataV1(new Date('x')), dataV1(5), dataV1({}), dataV1(null)]).toEqual([
      null,
      null,
      null,
      null,
      null,
    ]);
  });
});

describe('formato v1: escrita do histórico', () => {
  it('autor como o getAuditActor de hoje e entrada como o buildLogEntry', () => {
    expect(autorV1(null)).toEqual({ uid: 'desconhecido', email: 'sistema' });
    expect(autorV1({ uid: 'u', email: null })).toEqual({ uid: 'u', email: 'sistema' });
    const em = new Date('2026-12-10T10:00:00.000Z');
    const autor = { uid: 'u', email: 'a@b' };
    expect(entradaDeLogV1('CRIACAO', autor, em)).toEqual({
      acao: 'CRIACAO',
      por: 'a@b',
      uid: 'u',
      em: '2026-12-10T10:00:00.000Z',
      detalhes: '',
    });
    expect(entradaDeLogV1('EDICAO', autor, em, 'x', {})).not.toHaveProperty('alteracoes');
    expect(entradaDeLogV1('EDICAO', autor, em, 'x', { a: 1 })).toMatchObject({ alteracoes: { a: 1 } });
    // F3-T07: a versão do app que gravou, quando dada
    expect(entradaDeLogV1('EDICAO', autor, em, 'x', null, '0.0.0+abc')).toMatchObject({ appVersao: '0.0.0+abc' });
    expect(entradaDeLogV1('EDICAO', autor, em, 'x', null, '')).not.toHaveProperty('appVersao');
  });
});
