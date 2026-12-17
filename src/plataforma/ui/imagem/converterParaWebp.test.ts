// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';

import { converterParaWebp, tamanhoLegivel } from './converterParaWebp';

function prepararAmbienteImagem(
  larguraOriginal: number,
  alturaOriginal: number,
  aoCodificar: (canvas: HTMLCanvasElement, tipo: string | undefined, qualidade: number) => string,
) {
  vi.stubGlobal(
    'FileReader',
    class {
      result: string | null = null;
      onload: (() => void) | null = null;
      readAsDataURL() {
        this.result = 'data:image/png;base64,AAAA';
        this.onload?.();
      }
    },
  );
  vi.stubGlobal(
    'Image',
    class {
      width = larguraOriginal;
      height = alturaOriginal;
      onload: (() => void) | null = null;
      set src(_valor: string) {
        queueMicrotask(() => this.onload?.());
      }
    },
  );

  const operacoes: string[] = [];
  const ctxMock = {
    imageSmoothingEnabled: false,
    imageSmoothingQuality: 'low',
    _fillStyle: '',
    set fillStyle(valor: string) {
      this._fillStyle = valor;
      operacoes.push(`fillStyle:${valor}`);
    },
    get fillStyle() {
      return this._fillStyle;
    },
    fillRect(x: number, y: number, w: number, h: number) {
      operacoes.push(`fillRect:${x},${y},${w},${h}`);
    },
    drawImage(_img: unknown, x: number, y: number, w: number, h: number) {
      operacoes.push(`drawImage:${x},${y},${w},${h}`);
    },
  };

  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctxMock as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(function (
    this: HTMLCanvasElement,
    tipo?: string,
    qualidade?: number,
  ) {
    return aoCodificar(this, tipo, typeof qualidade === 'number' ? qualidade : 1);
  });

  return { operacoes };
}

describe('foto em WebP (F5-T05, F9-T06)', () => {
  it('o tamanho como hoje: KB até 1 MB, depois MB', () => {
    expect(tamanhoLegivel(1536)).toBe('1.5 KB');
    expect(tamanhoLegivel(2 * 1024 * 1024)).toBe('2.00 MB');
  });

  it('recusa o que não é imagem', async () => {
    await expect(converterParaWebp(new File(['x'], 'nota.txt', { type: 'text/plain' }))).rejects.toThrow(
      'Arquivo inválido.',
    );
  });

  it('usa JPEG sobre fundo branco quando o canvas não suporta WebP (Safari/iOS)', async () => {
    const chamadas: Array<{ tipo: string | undefined; qualidade: number }> = [];
    const { operacoes } = prepararAmbienteImagem(800, 400, (_canvas, tipo, qualidade) => {
      chamadas.push({ tipo, qualidade });
      if (tipo === 'image/webp') return `data:image/png;base64,${'A'.repeat(400)}`;
      return `data:image/jpeg;base64,${'B'.repeat(120)}`;
    });

    const arquivo = new File(['img'], 'foto.png', { type: 'image/png' });
    const resultado = await converterParaWebp(arquivo, 400, 0.82);

    expect(resultado.dataUrl).toBe(`data:image/jpeg;base64,${'B'.repeat(120)}`);
    expect(resultado.bytes).toBe(90);
    expect(chamadas).toEqual([
      { tipo: 'image/webp', qualidade: 0.82 },
      { tipo: 'image/jpeg', qualidade: 0.82 },
    ]);
    expect(operacoes).toEqual([
      'drawImage:0,0,400,200',
      'fillStyle:white',
      'fillRect:0,0,400,200',
      'drawImage:0,0,400,200',
    ]);
  });

  it('reduz qualidade e depois dimensões até caber em limiteBytes', async () => {
    const tentativas: Array<{ largura: number; altura: number; qualidade: number }> = [];
    prepararAmbienteImagem(1000, 500, (canvas, _tipo, qualidade) => {
      tentativas.push({ largura: canvas.width, altura: canvas.height, qualidade });
      // Só cabe quando largura <= 384 (após 2 reduções de 0.8: 600 -> 480 -> 384)
      const charsBase64 = canvas.width <= 384 && qualidade <= 0.38 ? 800 : 4000;
      return `data:image/webp;base64,${'A'.repeat(charsBase64)}`;
    });

    const arquivo = new File(['img'], 'grande.jpg', { type: 'image/jpeg' });
    const resultado = await converterParaWebp(arquivo, 600, 0.82, 1000);

    expect(resultado.bytes).toBe(600);
    expect(tentativas).toEqual([
      { largura: 600, altura: 300, qualidade: 0.82 },
      { largura: 600, altura: 300, qualidade: 0.72 },
      { largura: 600, altura: 300, qualidade: 0.6 },
      { largura: 600, altura: 300, qualidade: 0.48 },
      { largura: 600, altura: 300, qualidade: 0.38 },
      { largura: 480, altura: 240, qualidade: 0.38 },
      { largura: 384, altura: 192, qualidade: 0.38 },
    ]);
  });

  it('para ao atingir o limite de iterações mesmo se a imagem continuar maior que limiteBytes', async () => {
    const tentativas: number[] = [];
    prepararAmbienteImagem(500, 500, (canvas) => {
      tentativas.push(canvas.width);
      return `data:image/webp;base64,${'A'.repeat(4000)}`;
    });

    const arquivo = new File(['img'], 'enorme.webp', { type: 'image/webp' });
    const resultado = await converterParaWebp(arquivo, 400, 0.8, 100);

    expect(resultado.bytes).toBe(3000);
    // 1 inicial + 4 qualidades + 10 reduções de dimensão
    expect(tentativas).toHaveLength(15);
  });
});
