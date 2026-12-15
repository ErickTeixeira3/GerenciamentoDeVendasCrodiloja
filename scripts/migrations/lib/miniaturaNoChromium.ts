// Gerador de miniaturas da M006 no Chromium do Playwright (F6-T04; plano §5.2 e §6.3). Sem dependência nova: o
// Playwright já é do projeto (E2E), e o navegador decodifica a foto e a reduz num `<canvas>`, como o app faz no
// aparelho. A miniatura tem no máximo 96 px no lado maior e é WebP de até 8 KB: a qualidade desce até caber.
import { chromium, type Browser, type Page } from '@playwright/test';
import { BYTES_DA_MINIATURA, LADO_DA_MINIATURA, bytesDaDataUrl, type GeradorDeMiniatura } from './fotos';

/** Qualidades tentadas, da maior para a menor. */
const QUALIDADES = [0.85, 0.7, 0.55, 0.4, 0.25];

export interface GeradorNoChromium {
  readonly gerar: GeradorDeMiniatura;
  readonly fechar: () => Promise<void>;
}

/**
 * O Chromium do Playwright; se ele não estiver instalado (`%LOCALAPPDATA%\ms-playwright` vazio), o Chrome da máquina
 * (`channel: 'chrome'`), com um aviso. A miniatura pode variar entre versões do navegador: a execução mostra qual foi.
 */
async function abrirNavegador(): Promise<Browser> {
  try {
    return await chromium.launch({ headless: true });
  } catch (erro) {
    if (!/Executable doesn't exist/.test((erro as Error).message)) throw erro;
    console.warn('Aviso: o Chromium do Playwright não está instalado; as miniaturas usam o Chrome da máquina.');
    return chromium.launch({ headless: true, channel: 'chrome' });
  }
}

/** Abre um Chromium sem janela e sem rede; feche-o com `fechar()`. */
export async function abrirGeradorNoChromium(): Promise<GeradorNoChromium> {
  const navegador: Browser = await abrirNavegador();
  console.log(`Miniaturas: ${navegador.browserType().name()} ${navegador.version()}.`);
  const contexto = await navegador.newContext({ offline: true });
  const pagina: Page = await contexto.newPage();
  const gerar: GeradorDeMiniatura = async (dataUrl) => {
    const r = await pagina.evaluate(
      async ({ dataUrl, lado, qualidades }) => {
        const img = new Image();
        img.src = dataUrl;
        await img.decode();
        const escala = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.naturalWidth * escala));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * escala));
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('canvas sem contexto 2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        return {
          largura: img.naturalWidth,
          altura: img.naturalHeight,
          tentativas: qualidades.map((q) => canvas.toDataURL('image/webp', q)),
        };
      },
      { dataUrl, lado: LADO_DA_MINIATURA, qualidades: QUALIDADES },
    );
    const miniatura =
      r.tentativas.find(
        (t) => t.startsWith('data:image/webp;') && (bytesDaDataUrl(t) ?? Infinity) <= BYTES_DA_MINIATURA,
      ) ?? null;
    return { miniatura, largura: r.largura, altura: r.altura };
  };
  return { gerar, fechar: () => navegador.close() };
}
