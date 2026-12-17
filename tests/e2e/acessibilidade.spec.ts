// Acessibilidade WCAG 2.2 AA no navegador real (F9-T07; DoD-20): contraste, rótulos, foco e navegação por teclado.
import { createRequire } from 'node:module';
import type { Page } from '@playwright/test';

import { entrar, expect, irPara, test } from './suporte/app';

const requer = createRequire(import.meta.url);
const AXE_CAMINHO = requer.resolve('axe-core/axe.min.js');

interface ResultadoAxe {
  readonly violations: {
    readonly id: string;
    readonly impact?: string | null;
    readonly help: string;
    readonly nodes: { readonly target: string[]; readonly failureSummary?: string }[];
  }[];
}

async function coletarAxe(page: Page, contexto: string): Promise<string[]> {
  await page.addScriptTag({ path: AXE_CAMINHO });
  const resultado = (await page.evaluate(async () => {
    const g = globalThis as unknown as {
      axe: { run: (doc: Document, opts?: unknown) => Promise<ResultadoAxe> };
    };
    return g.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] },
    });
  })) as ResultadoAxe;

  const saida: string[] = [];
  for (const v of resultado.violations) {
    if (v.impact !== 'serious' && v.impact !== 'critical') continue;
    for (const no of v.nodes) {
      saida.push(`${contexto} -> ${v.id} (${v.impact}): ${no.target.join(' ')} | ${no.failureSummary ?? v.help}`);
    }
  }
  return saida;
}

test.describe('acessibilidade WCAG 2.2 AA (F9-T07)', () => {
  test('tema claro: login e telas principais sem violações sérias ou críticas', async ({ page }) => {
    test.setTimeout(60_000);
    const erros: string[] = [];

    await page.goto('/');
    await expect(page.getByRole('button', { name: /Entrar no Sistema/ })).toBeVisible();
    erros.push(...(await coletarAxe(page, 'Login [light]')));

    await entrar(page);
    erros.push(...(await coletarAxe(page, 'PDV [light]')));

    await irPara(page, 'Vendas');
    await expect(page.getByText('Histórico de Vendas')).toBeVisible();
    erros.push(...(await coletarAxe(page, 'Vendas [light]')));

    await irPara(page, 'Produtos');
    await expect(page.getByText('Catálogo & Categorias')).toBeVisible();
    erros.push(...(await coletarAxe(page, 'Produtos [light]')));

    await irPara(page, 'Regras de Preço');
    await expect(page.getByRole('heading', { name: 'Regras de Preço' })).toBeVisible();
    erros.push(...(await coletarAxe(page, 'Preços [light]')));

    expect(erros).toEqual([]);
  });

  test('tema escuro: telas principais sem violações sérias ou críticas', async ({ page }) => {
    test.setTimeout(60_000);
    const erros: string[] = [];

    await entrar(page);
    await page.getByTitle('Mudar para Modo Escuro').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    erros.push(...(await coletarAxe(page, 'PDV [dark]')));

    await irPara(page, 'Vendas');
    await expect(page.getByText('Histórico de Vendas')).toBeVisible();
    erros.push(...(await coletarAxe(page, 'Vendas [dark]')));

    await irPara(page, 'Produtos');
    await expect(page.getByText('Catálogo & Categorias')).toBeVisible();
    erros.push(...(await coletarAxe(page, 'Produtos [dark]')));

    await irPara(page, 'Regras de Preço');
    await expect(page.getByRole('heading', { name: 'Regras de Preço' })).toBeVisible();
    erros.push(...(await coletarAxe(page, 'Preços [dark]')));

    expect(erros).toEqual([]);
  });

  test('navegação por teclado: pular para conteúdo e trocar de seção', async ({ page }) => {
    await entrar(page);
    await page.keyboard.press('Tab');
    const pular = page.getByRole('link', { name: 'Pular para o conteúdo' });
    await expect(pular).toBeFocused();
    await pular.press('Enter');
    await expect(page.locator('#conteudo-principal')).toBeFocused();

    const abaVendas = page
      .getByRole('navigation', { name: 'Navegação principal' })
      .getByRole('button', { name: 'Vendas' });
    await abaVendas.focus();
    await expect(abaVendas).toBeFocused();
    await abaVendas.press('Enter');
    await expect(page.getByText('Histórico de Vendas')).toBeVisible();
  });
});
