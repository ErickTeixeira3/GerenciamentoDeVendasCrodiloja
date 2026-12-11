// Regras do check:estilos (F5-T01.b, DoD-13).
import { describe, expect, it } from 'vitest';

import { contarCores, contarEstilosFixos } from './estilosRegras.mjs';

describe('contarEstilosFixos', () => {
  it('conta style com propriedade comum, variável ou espalhamento; passa só o que tem propriedades customizadas', () => {
    expect(contarEstilosFixos(`<div style={{ display: 'flex', gap: '8px' }} />`)).toBe(1);
    expect(contarEstilosFixos(`<div style={{ color: ativo ? 'var(--primary)' : undefined }} />`)).toBe(1);
    expect(contarEstilosFixos(`<div style={estilo} />`)).toBe(1);
    expect(contarEstilosFixos(`<div style={{ ...base, '--x': 1 }} />`)).toBe(1);
    expect(contarEstilosFixos(`<div style={{ '--largura': \`\${pct}%\` }} />`)).toBe(0);
    expect(contarEstilosFixos(`<div style={{ '--a': 1, '--b': x ? 2 : 3 }} />`)).toBe(0);
    expect(contarEstilosFixos(`<div className={css.x} />`)).toBe(0);
  });

  it('cada style conta uma vez, mesmo com objetos aninhados', () => {
    expect(contarEstilosFixos(`<a style={{ a: { b: 1 } }} /><b style={{ c: 2 }} />`)).toBe(2);
  });
});

describe('contarCores', () => {
  it('conta hexadecimal, rgb, rgba, hsl com número; deixa passar os tokens', () => {
    expect(contarCores(`color: #fff; background: #0b0f19aa;`)).toBe(2);
    expect(contarCores(`rgba(0, 0, 0, 0.5) rgb(255 255 255) hsl(10 20% 30%)`)).toBe(3);
    expect(contarCores(`color: var(--primary); background: rgb(var(--rgb-verde) / 0.15);`)).toBe(0);
    expect(contarCores(`this.#cache; id: '#topo'`)).toBe(0);
  });
});
