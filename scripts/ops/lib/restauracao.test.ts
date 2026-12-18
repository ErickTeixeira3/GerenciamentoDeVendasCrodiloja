// Plano de restauração (F0-T03, R-0017): o que criar, sobrescrever ou manter, o código de confirmação e os lotes.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { exigirEscritaDeRestauracao, LIMITE_DO_LOTE, raizDaApi } from './escrita.mjs';
import { codigoDeConfirmacao, emLotes, escritasDoPlano, planejar, resumirPorColecao } from './restauracao.mjs';

const P = 'crodiloja-599eb';
const campos = (n: number) => ({ n: { integerValue: String(n) } });
const doBackup = [
  { caminho: 'Produtos/a', fields: campos(1) },
  { caminho: 'Produtos/b', fields: campos(2) },
  { caminho: 'Produtos/c', fields: campos(3) },
];
const noDestino = new Map([
  ['Produtos/a', { fields: campos(1), updateTime: 't1' }],
  ['Produtos/b', { fields: campos(9), updateTime: 't2' }],
  ['Produtos/x', { fields: {}, updateTime: 't3' }],
]);

describe('planejar', () => {
  const plano = planejar(doBackup, noDestino);

  it('mantém o igual, sobrescreve o diferente e cria o que falta', () => {
    expect(
      plano.operacoes.map((o: { caminho: string; acao: string; updateTime?: string }) => [
        o.caminho,
        o.acao,
        o.updateTime,
      ]),
    ).toEqual([
      ['Produtos/a', 'igual', 't1'],
      ['Produtos/b', 'sobrescrever', 't2'],
      ['Produtos/c', 'criar', undefined],
    ]);
  });

  it('nunca apaga: o que só existe no destino só aparece no relatório', () => {
    expect(plano.soNoDestino).toEqual(['Produtos/x']);
    expect(escritasDoPlano(plano, P).map((e: { update: { name: string } }) => e.update.name)).not.toContain(
      `projects/${P}/databases/(default)/documents/Produtos/x`,
    );
  });

  it('resume por coleção', () => {
    const resumo = resumirPorColecao(plano).get('Produtos');
    expect(resumo).toEqual({
      criar: ['Produtos/c'],
      sobrescrever: ['Produtos/b'],
      igual: ['Produtos/a'],
      soNoDestino: ['Produtos/x'],
    });
  });

  it('grava com pré-condição: updateTime para sobrescrever e exists: false para criar', () => {
    expect(escritasDoPlano(plano, P)).toEqual([
      {
        update: { name: `projects/${P}/databases/(default)/documents/Produtos/b`, fields: campos(2) },
        currentDocument: { updateTime: 't2' },
      },
      {
        update: { name: `projects/${P}/databases/(default)/documents/Produtos/c`, fields: campos(3) },
        currentDocument: { exists: false },
      },
    ]);
  });
});

describe('codigoDeConfirmacao', () => {
  const plano = planejar(doBackup, noDestino);
  const base = { destino: 'emulador:x', origem: 'o', plano };
  const codigo = codigoDeConfirmacao(base);

  it('tem 8 caracteres hexadecimais e é estável', () => {
    expect(codigo).toMatch(/^[0-9A-F]{8}$/);
    expect(codigoDeConfirmacao({ ...base, plano: planejar(doBackup, noDestino) })).toBe(codigo);
  });

  it.each([
    ['o destino', { destino: 'producao:x' }],
    ['a origem', { origem: 'o2' }],
    ['o backup de segurança', { backupAntes: 'b' }],
  ])('muda com %s', (_, mudanca) => {
    expect(codigoDeConfirmacao({ ...base, ...mudanca })).not.toBe(codigo);
  });

  it('muda se o destino mudou depois da simulação (outro updateTime)', () => {
    const outroEstado = new Map(noDestino);
    outroEstado.set('Produtos/b', { fields: campos(9), updateTime: 't2-novo' });
    expect(codigoDeConfirmacao({ ...base, plano: planejar(doBackup, outroEstado) })).not.toBe(codigo);
  });

  it('muda se qualquer documento a gravar mudar', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: doBackup.length - 1 }), fc.integer(), (i, n) => {
        fc.pre(n !== i + 1);
        const outro = doBackup.map((d, j) => (j === i ? { ...d, fields: campos(n) } : d));
        expect(codigoDeConfirmacao({ ...base, plano: planejar(outro, noDestino) })).not.toBe(codigo);
      }),
    );
  });
});

describe('emLotes', () => {
  it('divide 1.201 escritas em 500, 500 e 201', () => {
    expect(emLotes(Array(1201).fill(0), 500).map((lote: unknown[]) => lote.length)).toEqual([500, 500, 201]);
  });

  it('particiona a lista: mesma ordem, nenhum lote vazio ou acima do limite, só o último menor', () => {
    fc.assert(
      fc.property(fc.array(fc.nat(), { maxLength: 300 }), fc.integer({ min: 1, max: 50 }), (lista, tamanho) => {
        const lotes = emLotes(lista, tamanho);
        expect(lotes.flat()).toEqual(lista);
        expect(lotes).toHaveLength(Math.ceil(lista.length / tamanho));
        lotes.forEach((lote: number[], i: number) => {
          expect(lote.length).toBeGreaterThan(0);
          expect(lote.length).toBe(i < lotes.length - 1 ? tamanho : lote.length);
          expect(lote.length).toBeLessThanOrEqual(tamanho);
        });
      }),
    );
  });
});

describe('plano × lista fechada de escrita', () => {
  const id = fc.stringMatching(/^[A-Za-z0-9]{1,8}$/);
  const caso = fc
    .uniqueArray(id, { minLength: 1, maxLength: 40 })
    .chain((ids) =>
      fc.tuple(
        fc.constant(ids),
        fc.array(fc.integer({ min: 0, max: 3 }), { minLength: ids.length, maxLength: ids.length }),
        fc.uniqueArray(id, { maxLength: 10 }),
      ),
    );

  it('as escritas de qualquer plano passam pela lista fechada, em lotes de até 500', () => {
    fc.assert(
      fc.property(caso, ([ids, valores, extras]) => {
        const backup = ids.map((i, j) => ({ caminho: `Produtos/${i}`, fields: campos(valores[j] ?? 0) }));
        // No destino: metade dos ids do backup (com o valor 0) e alguns que só existem lá.
        const destino = new Map(
          [...ids.filter((_, j) => j % 2 === 0), ...extras.filter((e) => !ids.includes(e))].map((i) => [
            `Produtos/${i}`,
            { fields: campos(0), updateTime: `t-${i}` },
          ]),
        );
        const plano = planejar(backup, destino);
        const escritas = escritasDoPlano(plano, P);
        const permitidos = new Set(escritas.map((e: { update: { name: string } }) => e.update.name));
        expect(escritas).toHaveLength(plano.operacoes.filter((o: { acao: string }) => o.acao !== 'igual').length);
        for (const lote of emLotes(escritas, LIMITE_DO_LOTE)) {
          const corpo = { writes: lote };
          const raiz = raizDaApi(P);
          exigirEscritaDeRestauracao({
            metodo: 'POST',
            url: `${raiz}/documents:commit`,
            corpo,
            projeto: P,
            raiz,
            permitidos,
          });
        }
        for (const e of escritas) {
          const caminho = e.update.name.split('/documents/')[1] ?? '';
          expect('exists' in e.currentDocument).toBe(!destino.has(caminho));
        }
      }),
    );
  });
});
