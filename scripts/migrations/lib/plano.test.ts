// Plano das escritas e desfazer das migrações (F6-T04): funções puras, sem rede.
import { describe, expect, it } from 'vitest';
import { planejarDesfazer, type ArquivoDoDesfazer } from './desfazer';
import { juntarGerados, planejarMigracao, planoDeRestauracao, resumirPorMigracao } from './plano';
import { codificar, codificarCampos, decodificarCampos, instante, mesmoDocumento, Referencia } from './valores';

const doc = (versao: number, x = 1) => ({ versao, x, em: instante('2026-12-01T10:00:00Z') });

describe('valores', () => {
  it('codifica e decodifica pelo valor, com horário em microssegundos', () => {
    const d = { n: 3, r: 2.5, t: instante('2026-12-01T10:00:00.1234567Z'), l: [], m: {}, s: 'a', b: true, z: null };
    const rest = codificarCampos(d);
    expect(rest['n']).toEqual({ integerValue: '3' });
    expect(rest['r']).toEqual({ doubleValue: 2.5 });
    expect(rest['t']).toEqual({ timestampValue: '2026-12-01T10:00:00.123456Z' });
    expect(mesmoDocumento(decodificarCampos(rest), d)).toBe(true);
    // O Firestore devolve o horário sem os zeros finais: continua igual pelo valor.
    expect(
      mesmoDocumento(decodificarCampos({ t: { timestampValue: '2026-12-01T10:00:00Z' } }), {
        t: instante('2026-12-01T10:00:00.000000Z'),
      }),
    ).toBe(true);
  });

  it('não grava referência (v2 guarda ids)', () => {
    expect(() => codificar(new Referencia('projects/p/databases/(default)/documents/A/b'))).toThrow(
      'referência não é gravada',
    );
  });
});

describe('plano da migração', () => {
  const gerados = juntarGerados([
    {
      id: 'M001',
      resultado: {
        documentos: [
          { caminho: 'A/a', dados: doc(1) },
          { caminho: 'A/b', dados: doc(1) },
        ],
        avisos: [],
      },
    },
    {
      id: 'M014',
      resultado: {
        documentos: [
          { caminho: 'A/b', dados: doc(2) },
          { caminho: 'A/c', dados: doc(1) },
          { caminho: 'A/d', dados: doc(1) },
        ],
        avisos: [],
      },
    },
  ]);

  it('o documento da migração que roda depois vale', () => {
    expect(gerados.get('A/b')).toEqual({ migracao: 'M014', dados: doc(2) });
  });

  it('cria, sobrescreve, mantém (versão maior no destino) e reconhece iguais', () => {
    const destino = {
      docs: new Map([
        ['A/b', doc(1)],
        ['A/c', doc(5)],
        ['A/d', decodificarCampos(codificarCampos(doc(1)))],
      ]),
      atualizacoes: new Map([
        ['A/b', 't1'],
        ['A/c', 't2'],
        ['A/d', 't3'],
      ]),
    };
    const ops = planejarMigracao(gerados, destino);
    expect(ops.map((o) => [o.caminho, o.acao, o.updateTime ?? null])).toEqual([
      ['A/a', 'criar', null],
      ['A/b', 'sobrescrever', 't1'],
      ['A/c', 'manter', 't2'],
      ['A/d', 'igual', 't3'],
    ]);
    expect(planoDeRestauracao(ops).operacoes.map((o) => o.acao)).toEqual(['criar', 'sobrescrever', 'igual', 'igual']);
    expect(resumirPorMigracao(ops).get('M014')).toEqual({ criar: 0, sobrescrever: 1, igual: 1, manter: 1 });
  });
});

describe('planejarDesfazer', () => {
  const arquivo: ArquivoDoDesfazer = {
    execucao: 'e1',
    ambiente: 'emulator',
    destino: 'emulador:x',
    empresaId: 'crodiloja',
    migracoes: ['M001'],
    registros: [],
    itens: [
      { caminho: 'A/a', acao: 'apagar', updateTime: 't1' },
      { caminho: 'A/b', acao: 'restaurar', updateTime: 't2', fields: { x: { integerValue: '1' } } },
      { caminho: 'A/c', acao: 'apagar', updateTime: 't3' },
      { caminho: 'A/d', acao: 'apagar', updateTime: 't4' },
    ],
  };
  it('só mexe no que continua como a migração deixou', () => {
    const atuais = new Map([
      ['A/a', 't1'],
      ['A/b', 't2'],
      ['A/c', 'editado-depois'],
    ]);
    const r = planejarDesfazer(arquivo, atuais, (c) => `n/${c}`);
    expect(r.escritas.map((e) => e.escrita)).toEqual([
      { delete: 'n/A/a', currentDocument: { updateTime: 't1' } },
      { update: { name: 'n/A/b', fields: { x: { integerValue: '1' } } }, currentDocument: { updateTime: 't2' } },
    ]);
    expect(r.mudaram).toEqual(['A/c', 'A/d']);
  });
});
