// check:registro (F0-T10, DoD-21).
import { describe, expect, it } from 'vitest';
import { numerosCitados, problemasDoRegistro, problemasDosCommits } from './conferirRegistro.mjs';

const registro = (indice: string[], entradas: string[]) =>
  [
    '| Registro | Data |',
    '|---|---|',
    ...indice.map((n) => `| [R-${n}](#r-${n}) | 2026-12-09 |`),
    '## R-nnnn',
    ...entradas.map((n) => `## R-${n}\n\ntexto`),
  ].join('\n');

describe('problemasDoRegistro', () => {
  it('aceita entradas em sequência com o índice igual', () => {
    const { problemas, entradas } = problemasDoRegistro(registro(['0001', '0002'], ['0001', '0002']));
    expect(problemas).toEqual([]);
    expect([...entradas]).toEqual([1, 2]);
  });

  it('acusa buraco, repetição, linha do índice faltando e âncora errada', () => {
    expect(problemasDoRegistro(registro(['0001', '0003'], ['0001', '0003'])).problemas).toEqual([
      'Entrada fora de sequência: R-0003 na posição de R-0002.',
    ]);
    expect(problemasDoRegistro(registro(['0001'], ['0001', '0002'])).problemas).toEqual([
      'Entradas sem linha no índice: R-0002.',
    ]);
    expect(problemasDoRegistro(registro(['0002', '0001'], ['0001', '0002'])).problemas).toEqual([
      'O índice não está na mesma ordem das entradas.',
    ]);
    expect(problemasDoRegistro('| [R-0001](#r-0002) |\n## R-0001').problemas).toEqual([
      'Linhas do índice com âncora errada: R-0001.',
    ]);
  });
});

describe('numerosCitados', () => {
  it('lê um número, uma faixa, uma lista e o marcador dos agentes', () => {
    expect(numerosCitados('feat(x): algo [F0-T06] (R-0019)')).toEqual([19]);
    expect(numerosCitados('docs: plano [F0-T00, F0-T02] (R-0001–R-0005)')).toEqual([1, 2, 3, 4, 5]);
    expect(numerosCitados('fix: x (R-0006, R-0008)')).toEqual([6, 8]);
    expect(numerosCitados('feat: x [F0-T12] (R-????)')).toEqual(['????']);
    expect(numerosCitados('feat: sem registro')).toBeNull();
    expect(numerosCitados('feat: R-0001 no meio, mas não no fim')).toBeNull();
  });
});

describe('problemasDosCommits', () => {
  const entradas = new Set([1, 2]);
  const c = (assunto: string) => ({ hash: 'abcdef1234', assunto });

  it('aceita commits com entrada existente', () => {
    expect(problemasDosCommits([c('a (R-0001)'), c('b (R-0001–R-0002)')], entradas, 'refactor/arquitetura')).toEqual(
      [],
    );
  });

  it('acusa commit sem citação ou com número inexistente', () => {
    expect(problemasDosCommits([c('sem nada'), c('x (R-0003)')], entradas, 'refactor/arquitetura')).toEqual([
      'abcdef1 não cita a entrada do REGISTRO: "sem nada".',
      'abcdef1 cita R-0003, que não existe no REGISTRO.',
    ]);
  });

  it('aceita (R-????) só numa branch agente/*', () => {
    expect(problemasDosCommits([c('x (R-????)')], entradas, 'agente/f0-t12')).toEqual([]);
    expect(problemasDosCommits([c('x (R-????)')], entradas, 'refactor/arquitetura')).toEqual([
      'abcdef1 usa (R-????), que só vale numa branch agente/* (está em refactor/arquitetura).',
    ]);
  });
});
