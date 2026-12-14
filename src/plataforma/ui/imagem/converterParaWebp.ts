// A foto do produto em WebP, convertida no navegador (F5-T05; antes `services/storageService.js`): o DataURL vai direto
// no documento do produto, como hoje (D-82). Sem o Firebase.
export interface FotoConvertida {
  readonly dataUrl: string;
  readonly bytes: number;
  /** "12.3 KB" ou "1.20 MB", como hoje. */
  readonly tamanho: string;
}

const EXTENSOES = /\.(jpe?g|png|webp|gif|bmp|heic)$/i;

export const tamanhoLegivel = (bytes: number): string =>
  bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / (1024 * 1024)).toFixed(2)} MB`;

/** Reduz a imagem ao maior lado `dimensaoMaxima` e a grava em WebP com a `qualidade` (0 a 1). */
export function converterParaWebp(arquivo: File, dimensaoMaxima = 400, qualidade = 0.8): Promise<FotoConvertida> {
  return new Promise((resolver, rejeitar) => {
    if (!arquivo.type.startsWith('image/') && !EXTENSOES.test(arquivo.name)) {
      rejeitar(new Error('Arquivo inválido.'));
      return;
    }
    const leitor = new FileReader();
    leitor.onerror = () => rejeitar(new Error('Erro ao ler imagem.'));
    leitor.onload = () => {
      const img = new Image();
      img.onerror = () => rejeitar(new Error('Erro ao processar imagem.'));
      img.onload = () => {
        let { width: largura, height: altura } = img;
        if (largura > dimensaoMaxima || altura > dimensaoMaxima) {
          if (largura > altura) {
            altura = Math.round((altura * dimensaoMaxima) / largura);
            largura = dimensaoMaxima;
          } else {
            largura = Math.round((largura * dimensaoMaxima) / altura);
            altura = dimensaoMaxima;
          }
        }
        const tela = document.createElement('canvas');
        tela.width = largura;
        tela.height = altura;
        const ctx = tela.getContext('2d');
        if (!ctx) {
          rejeitar(new Error('Erro no canvas.'));
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, largura, altura);
        const dataUrl = tela.toDataURL('image/webp', qualidade);
        tela.toBlob(
          (blob) => {
            const bytes = blob ? blob.size : Math.round((dataUrl.length * 3) / 4);
            resolver({ dataUrl, bytes, tamanho: tamanhoLegivel(bytes) });
          },
          'image/webp',
          qualidade,
        );
      };
      img.src = String(leitor.result);
    };
    leitor.readAsDataURL(arquivo);
  });
}
