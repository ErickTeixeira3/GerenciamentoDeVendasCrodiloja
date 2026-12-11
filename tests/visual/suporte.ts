// Base das capturas de tela (F5-T01.a, D-81). Cada teste começa com o emulador recarregado com os dados sintéticos do
// E2E (`tests/e2e/suporte/dados.ts`), gerados numa data fixa, e o navegador com o relógio parado nessa data: as datas
// relativas das vendas e os filtros de período saem sempre iguais. O tema vem do projeto (`claro` ou `escuro`).
import { expect, test as base, type Page } from '@playwright/test';

import { emuladorDaInstancia, SENHA_DO_EMULADOR } from '../../scripts/seed/lib/carga.mjs';
import { CONTA, documentos } from '../e2e/suporte/dados';

/** A data dos dados e do relógio do navegador (15h em Brasília). */
export const DATA_FIXA = new Date('2026-12-01T18:00:00.000Z');

/** Os três layouts do aceite da F5: tablet deitado (Galaxy Tab S6 Lite), celular em pé e celular deitado. */
export const LAYOUTS = {
  tablet: { width: 1334, height: 800 },
  'celular-em-pe': { width: 390, height: 844 },
  'celular-deitado': { width: 844, height: 390 },
} as const;
export type Layout = keyof typeof LAYOUTS;

export const test = base.extend<{ tema: 'light' | 'dark'; preparado: void }>({
  tema: ['light', { option: true }],
  locale: 'pt-BR',
  timezoneId: 'America/Sao_Paulo',
  viewport: LAYOUTS.tablet,
  preparado: [
    async ({ page, tema }, usar) => {
      const emulador = emuladorDaInstancia(process.env);
      await emulador.limpar();
      await emulador.criarConta(CONTA, SENHA_DO_EMULADOR);
      await emulador.gravar(documentos(DATA_FIXA));
      await page.clock.setFixedTime(DATA_FIXA);
      await page.addInitScript((t) => {
        if (!localStorage.getItem('crodiloja_theme')) localStorage.setItem('crodiloja_theme', t);
      }, tema);
      await usar();
    },
    { auto: true },
  ],
});
export { expect };

/**
 * Fotografa a tela em cada layout pedido (padrão: os três). A versão do app muda a cada commit e, com ela, a largura
 * do texto, que desloca o resto da barra: antes da captura, ela vira um texto fixo do mesmo formato.
 * Até 100 pixels diferentes por captura são ruído de renderização, como o do fundo desfocado dos modais
 * (`maxDiffPixels` na configuração); um deslocamento de 1 px num bloco já passa de centenas.
 */
export async function fotografar(
  page: Page,
  tela: string,
  layouts: readonly Layout[] = Object.keys(LAYOUTS) as Layout[],
) {
  for (const layout of layouts) {
    await page.setViewportSize(LAYOUTS[layout]);
    // O mouse fica fora da tela, para nenhum hover entrar na captura.
    await page.mouse.move(LAYOUTS[layout].width - 1, LAYOUTS[layout].height - 1);
    await page.evaluate(async () => {
      for (const e of document.querySelectorAll('.versao-do-app')) e.textContent = 'v0.0.0+0000000';
      await document.fonts.ready;
    });
    await expect(page).toHaveScreenshot(`${tela}-${layout}.png`);
  }
  await page.setViewportSize(LAYOUTS.tablet);
}

/** O caminho de uma seção da loja de teste. */
export const secao = (caminho: string) => `/e/crodiloja/l/principal/${caminho}`;
