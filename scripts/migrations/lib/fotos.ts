// Fotos dos produtos para a M006 e a M007 (F6-T04; plano §6.3; D-21): a foto de hoje (`fotoUrl`, com os fallbacks
// `foto`, `imagemUrl` e `imagem`) vai inteira para `FotosProdutos/{id}`, e o produto guarda uma miniatura de 96 px.
// Gerar a miniatura exige decodificar a imagem, o que fica numa porta (`GeradorDeMiniatura`): o executor usa o
// Chromium do Playwright (`miniaturaNoChromium.ts`), e os testes, um gerador falso.
import type { DocDaRaiz } from './contexto';

/** Lado maior da miniatura, em pixels, e o tamanho máximo (WebP de até 8 KB, plano §5.2). */
export const LADO_DA_MINIATURA = 96;
export const BYTES_DA_MINIATURA = 8 * 1024;
/** A foto: WebP de até 300 KB (esquema `FotosProdutos`). */
export const BYTES_DA_FOTO = 300 * 1024;

export interface MiniaturaGerada {
  /** Data URL da miniatura (WebP), ou `null` se não coube em 8 KB. */
  readonly miniatura: string | null;
  readonly largura: number;
  readonly altura: number;
}

/** Decodifica a foto e gera a miniatura. Lança erro se a imagem não abrir. */
export type GeradorDeMiniatura = (dataUrl: string) => Promise<MiniaturaGerada>;

export interface FotoPreparada extends MiniaturaGerada {
  readonly dataUrl: string;
  readonly bytes: number;
}

export interface FotosPreparadas {
  readonly porProduto: ReadonlyMap<string, FotoPreparada>;
  readonly avisos: readonly string[];
}

/** A foto gravada hoje no produto (`fotoUrl`, depois `foto`, `imagemUrl` e `imagem`), ou vazio. */
export function fotoDoProdutoV1(d: DocDaRaiz): string {
  for (const campo of ['fotoUrl', 'foto', 'imagemUrl', 'imagem']) {
    const v = d.dados[campo];
    if (typeof v === 'string' && v.trim()) return v.trim();
  }
  return '';
}

/** Bytes de uma data URL em base64; `null` se não for uma. */
export function bytesDaDataUrl(dataUrl: string): number | null {
  const m = /^data:[^;,]+;base64,([A-Za-z0-9+/=\s]*)$/.exec(dataUrl);
  if (!m) return null;
  const b64 = (m[1] ?? '').replace(/\s/g, '');
  const sobra = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  return Math.floor((b64.length * 3) / 4) - sobra;
}

/** Prepara as fotos de todos os produtos da raiz (antes das migrações, que são síncronas). */
export async function prepararFotos(
  produtos: readonly DocDaRaiz[],
  gerar: GeradorDeMiniatura,
): Promise<FotosPreparadas> {
  const porProduto = new Map<string, FotoPreparada>();
  const avisos: string[] = [];
  for (const p of produtos) {
    const dataUrl = fotoDoProdutoV1(p);
    if (!dataUrl) continue;
    const bytes = bytesDaDataUrl(dataUrl);
    if (bytes === null) {
      avisos.push(`Produto ${p.id}: a foto não é uma data URL em base64; fica sem foto (precisa de conferência).`);
      continue;
    }
    if (bytes > BYTES_DA_FOTO) {
      avisos.push(`Produto ${p.id}: a foto tem ${bytes} bytes, acima de ${BYTES_DA_FOTO}; fica sem foto.`);
      continue;
    }
    try {
      const gerada = await gerar(dataUrl);
      if (!gerada.miniatura) avisos.push(`Produto ${p.id}: a miniatura não coube em ${BYTES_DA_MINIATURA} bytes.`);
      porProduto.set(p.id, { ...gerada, dataUrl, bytes });
    } catch (erro) {
      avisos.push(`Produto ${p.id}: a foto não abriu (${erro instanceof Error ? erro.message : String(erro)}).`);
    }
  }
  return { porProduto, avisos };
}
