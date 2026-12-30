// Acessibilidade no navegador real (F9-T07, F15-T03; DoD-20): o axe da tela inteira e a navegação só com o teclado.
import { createRequire } from 'node:module';
import type { Locator, Page } from '@playwright/test';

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

/** As violações sérias e críticas (WCAG 2.2 AA) da tela como ela está agora, com o contexto na frente. */
export async function coletarAxe(page: Page, contexto: string): Promise<string[]> {
  await page.addScriptTag({ path: AXE_CAMINHO });
  const resultado = (await page.evaluate(async () => {
    const g = globalThis as unknown as {
      axe: { run: (doc: Document, opts?: unknown) => Promise<ResultadoAxe> };
    };
    // Uma animação no meio (janela ou aviso que surge) mudaria o contraste medido: espera todas terminarem e, se outra
    // começou durante a medição, mede de novo.
    const emAndamento = () =>
      document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity);
    let comecou = false;
    const marcar = () => (comecou = true);
    document.addEventListener('animationstart', marcar, true);
    try {
      for (let vez = 1; ; vez += 1) {
        await Promise.allSettled(emAndamento().map((a) => a.finished));
        comecou = false;
        const medido = await g.axe.run(document, {
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] },
        });
        if ((!comecou && emAndamento().length === 0) || vez === 5) return medido;
      }
    } finally {
      document.removeEventListener('animationstart', marcar, true);
    }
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

/** O elemento com foco: o que ele é, e se dá para ver que está com o foco (contorno, sombra ou o do rótulo dele). */
const comFoco = (page: Page) =>
  page.evaluate(() => {
    const e = document.activeElement;
    if (!e || e === document.body) return null;
    const visivel = (alvo: Element | null) => {
      if (!alvo) return false;
      const estilo = getComputedStyle(alvo);
      return estilo.outlineStyle !== 'none' || estilo.boxShadow !== 'none';
    };
    // Um campo escondido de propósito (a caixa do filtro, o arquivo da foto) mostra o foco no rótulo que o cobre.
    const escondido = getComputedStyle(e).opacity === '0';
    return {
      nome: `<${e.tagName.toLowerCase()}> ${e.getAttribute('aria-label') ?? e.getAttribute('title') ?? e.textContent?.trim().slice(0, 40) ?? ''}`,
      visivel: visivel(escondido ? e.closest('label') : e),
    };
  });

/** Só com o Tab, até o foco chegar no elemento. Cada parada no caminho precisa mostrar o foco. */
export async function tabAte(page: Page, alvo: Locator, maximo = 120): Promise<void> {
  await alvo.waitFor({ state: 'attached' });
  const paradas: string[] = [];
  for (let i = 0; i <= maximo; i += 1) {
    const foco = await comFoco(page);
    if (foco && i > 0) {
      paradas.push(foco.nome);
      if (!foco.visivel) throw new Error(`O foco não aparece em ${foco.nome}`);
    }
    if (await alvo.evaluate((e) => e === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  throw new Error(`O Tab não chegou em ${String(alvo)}. Paradas: ${paradas.join(' · ')}`);
}

/** Chega no elemento com o Tab e o aciona com o Enter. */
export async function acionar(page: Page, alvo: Locator): Promise<void> {
  await tabAte(page, alvo);
  await page.keyboard.press('Enter');
}
