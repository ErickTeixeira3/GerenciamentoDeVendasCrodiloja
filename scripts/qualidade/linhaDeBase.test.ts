// Linha de base das verificações do `verify` (F0-T09): só diminui, e a folga não pode ser reaproveitada.
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apagarPastaTemporaria, pastaTemporaria } from '../../tests/suporte/pastaTemporaria';
import { conferirLinhaDeBase } from './linhaDeBase.mjs';

let pasta = '';
let arquivo = '';
beforeEach(() => {
  pasta = pastaTemporaria();
  arquivo = path.join(pasta, 'base.json');
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => apagarPastaTemporaria(pasta));

const conferir = (atuais: Record<string, number>, ...argumentos: string[]) =>
  conferirLinhaDeBase({ titulo: 'Teste', arquivo, comando: 'npm run x', atuais, argumentos });
const lerBase = () => JSON.parse(fs.readFileSync(arquivo, 'utf8'));
const gravarBase = (base: Record<string, number>) => fs.writeFileSync(arquivo, JSON.stringify(base));

describe('conferirLinhaDeBase', () => {
  it('--criar grava as contagens em ordem, sem zeros, e não recria uma que já existe', () => {
    expect(conferir({ b: 2, a: 1, c: 0 }, '--criar')).toBe(0);
    expect(fs.readFileSync(arquivo, 'utf8')).toBe('{\n  "a": 1,\n  "b": 2\n}\n');
    expect(conferir({ a: 9 }, '--criar')).toBe(1);
    expect(lerBase()).toEqual({ a: 1, b: 2 });
  });

  it('sem linha de base, falha', () => {
    expect(conferir({})).toBe(1);
  });

  it('igual à linha de base, passa', () => {
    gravarBase({ a: 1, b: 2 });
    expect(conferir({ a: 1, b: 2 })).toBe(0);
  });

  it.each([
    ['uma contagem que aumentou', { a: 2, b: 2 }],
    ['uma chave nova', { a: 1, b: 2, c: 1 }],
    ['uma que aumentou e outra que diminuiu', { a: 2, b: 1 }],
  ])('falha com %s, mesmo com --atualizar, e não mexe na linha de base', (_, atuais) => {
    gravarBase({ a: 1, b: 2 });
    expect(conferir(atuais, '--atualizar')).toBe(1);
    expect(lerBase()).toEqual({ a: 1, b: 2 });
  });

  it('abaixo da linha de base, falha até ser atualizada, para a folga não ser reaproveitada', () => {
    gravarBase({ a: 1, b: 2 });
    expect(conferir({ b: 1 })).toBe(1);
    expect(lerBase()).toEqual({ a: 1, b: 2 });
    expect(conferir({ b: 1 }, '--atualizar')).toBe(0);
    expect(lerBase()).toEqual({ b: 1 });
    expect(conferir({ b: 1 })).toBe(0);
  });
});
