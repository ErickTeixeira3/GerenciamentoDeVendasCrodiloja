// A foto do produto em WebP (ou JPEG quando o navegador não suporta WebP, ex. Safari/iOS), convertida no navegador
// (F5-T05, F9-T06; antes `services/storageService.js`): o DataURL vai direto no documento do produto, como hoje (D-82).
// Sem o Firebase.
import { t } from '../../i18n/t';

export interface FotoConvertida {
  readonly dataUrl: string;
  readonly bytes: number;
  /** "12.3 KB" ou "1.20 MB", como hoje. */
  readonly tamanho: string;
}

const EXTENSOES = /\.(jpe?g|png|webp|gif|bmp|heic)$/i;
const QUALIDADES_REDUCAO = [0.72, 0.6, 0.48, 0.38] as const;
const MAX_REDUCOES_DIMENSAO = 10;

export const tamanhoLegivel = (bytes: number): string =>
  bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / (1024 * 1024)).toFixed(2)} MB`;

function bytesDeDataUrl(dataUrl: string): number {
  const idx = dataUrl.indexOf(',');
  const base64 = idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl;
  const preenchimento = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - preenchimento);
}

function desenhar(
  tela: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  largura: number,
  altura: number,
  fundoBranco: boolean,
): void {
  if (tela.width !== largura) tela.width = largura;
  if (tela.height !== altura) tela.height = altura;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (fundoBranco) {
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, largura, altura);
  }
  ctx.drawImage(img, 0, 0, largura, altura);
}

/** Reduz a imagem ao maior lado `dimensaoMaxima` e a grava em WebP (ou JPEG no Safari) respeitando `limiteBytes`. */
export function converterParaWebp(
  arquivo: File,
  dimensaoMaxima = 400,
  qualidade = 0.8,
  limiteBytes?: number,
): Promise<FotoConvertida> {
  return new Promise((resolver, rejeitar) => {
    if (!arquivo.type.startsWith('image/') && !EXTENSOES.test(arquivo.name)) {
      rejeitar(new Error(t('comum.imagem.arquivoInvalido')));
      return;
    }
    const leitor = new FileReader();
    leitor.onerror = () => rejeitar(new Error(t('comum.imagem.erroAoLer')));
    leitor.onload = () => {
      const img = new Image();
      img.onerror = () => rejeitar(new Error(t('comum.imagem.erroAoProcessar')));
      img.onload = () => {
        let { width: largura, height: altura } = img;
        if (largura < 1 || altura < 1) {
          rejeitar(new Error(t('comum.imagem.erroAoProcessar')));
          return;
        }
        if (largura > dimensaoMaxima || altura > dimensaoMaxima) {
          if (largura > altura) {
            altura = Math.max(1, Math.round((altura * dimensaoMaxima) / largura));
            largura = dimensaoMaxima;
          } else {
            largura = Math.max(1, Math.round((largura * dimensaoMaxima) / altura));
            altura = dimensaoMaxima;
          }
        }
        const tela = document.createElement('canvas');
        const ctx = tela.getContext('2d');
        if (!ctx) {
          rejeitar(new Error(t('comum.imagem.erroNoCanvas')));
          return;
        }
        desenhar(tela, ctx, img, largura, altura, false);
        let formato: 'image/webp' | 'image/jpeg' = 'image/webp';
        let dataUrl = tela.toDataURL(formato, qualidade);
        if (!dataUrl.startsWith('data:image/webp')) {
          formato = 'image/jpeg';
          desenhar(tela, ctx, img, largura, altura, true);
          dataUrl = tela.toDataURL(formato, qualidade);
        }
        let bytes = bytesDeDataUrl(dataUrl);
        let qualidadeAtual = qualidade;
        if (limiteBytes !== undefined && bytes > limiteBytes) {
          for (const q of QUALIDADES_REDUCAO) {
            if (q >= qualidade) continue;
            qualidadeAtual = q;
            dataUrl = tela.toDataURL(formato, qualidadeAtual);
            bytes = bytesDeDataUrl(dataUrl);
            if (bytes <= limiteBytes) break;
          }
          for (let i = 0; i < MAX_REDUCOES_DIMENSAO && bytes > limiteBytes; i++) {
            const novaLargura = Math.max(1, Math.round(largura * 0.8));
            const novaAltura = Math.max(1, Math.round(altura * 0.8));
            if (novaLargura === largura && novaAltura === altura) break;
            largura = novaLargura;
            altura = novaAltura;
            desenhar(tela, ctx, img, largura, altura, formato === 'image/jpeg');
            dataUrl = tela.toDataURL(formato, qualidadeAtual);
            bytes = bytesDeDataUrl(dataUrl);
          }
        }
        resolver({ dataUrl, bytes, tamanho: tamanhoLegivel(bytes) });
      };
      img.src = String(leitor.result);
    };
    leitor.readAsDataURL(arquivo);
  });
}
