/**
 * Converte qualquer arquivo de imagem para WebP otimizado no navegador
 * e retorna a string DataURL (Base64 WebP) para ser salva diretamente
 * no documento do produto no Firestore.
 */
export function convertImageToWebP(file, maxDimension = 400, quality = 0.8) {
  return new Promise((resolve, reject) => {
    if (!file || (!file.type?.startsWith('image/') && !file.name?.match(/\.(jpe?g|png|webp|gif|bmp|heic)$/i))) {
      return reject(new Error('Arquivo inválido.'));
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Erro ao ler imagem.'));

    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Erro ao processar imagem.'));

      img.onload = () => {
        let { width, height } = img;

        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          return reject(new Error('Erro no canvas.'));
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/webp', quality);

        canvas.toBlob(
          (blob) => {
            const size = blob ? blob.size : Math.round((dataUrl.length * 3) / 4);
            const formattedSize = size < 1024 * 1024 
              ? `${(size / 1024).toFixed(1)} KB` 
              : `${(size / (1024 * 1024)).toFixed(2)} MB`;

            resolve({
              blob,
              dataUrl,
              sizeBytes: size,
              formattedSize
            });
          },
          'image/webp',
          quality
        );
      };

      img.src = e.target.result;
    };

    reader.readAsDataURL(file);
  });
}

/**
 * Retorna a imagem WebP otimizada para ser salva diretamente no documento
 */
export async function uploadProductImage(webpBlob, dataUrl) {
  if (dataUrl) return dataUrl;
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.readAsDataURL(webpBlob);
  });
}

export async function deleteProductImage() {
  // A foto fica diretamente no documento do produto, não requer limpeza externa
  return Promise.resolve();
}
