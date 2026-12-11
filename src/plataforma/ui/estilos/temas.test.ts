// @vitest-environment jsdom
// Cores por loja (F5-T01.b; D-53): só a `padrao` existe até o perfil da loja (F6); uma opção desconhecida cai nela.
import { describe, expect, it } from 'vitest';

import { aplicarCorDaLoja, COR_PADRAO, opcaoDeCor } from './temas';

describe('cores por loja', () => {
  it('a opção existente vale; ausente ou desconhecida vira a padrão', () => {
    expect(opcaoDeCor('padrao')).toBe('padrao');
    expect(opcaoDeCor(undefined)).toBe(COR_PADRAO);
    expect(opcaoDeCor(null)).toBe(COR_PADRAO);
    expect(opcaoDeCor('roxo-que-saiu')).toBe(COR_PADRAO);
  });

  it('aplica na raiz por data-cor', () => {
    const raiz = document.createElement('html');
    expect(aplicarCorDaLoja(raiz, 'nao-existe')).toBe('padrao');
    expect(raiz.getAttribute('data-cor')).toBe('padrao');
  });
});
