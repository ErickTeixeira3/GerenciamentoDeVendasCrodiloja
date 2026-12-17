// Medidas da foto v2 (F6-T02.c, F9-T06; D-21): bytes do base64 e largura e altura do cabeçalho do WebP, JPEG ou PNG.
import { describe, expect, it } from 'vitest';

import { CARACTERES_DA_MINIATURA, medirFotoV2, miniaturaDaFoto } from './fotoV2';

const WEBP_1X1 = 'data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA=';
const WEBP_SEM_PERDA_1X1 = 'data:image/webp;base64,UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==';
const PNG_1X1 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

const base64 = (bytes: readonly number[]) => btoa(String.fromCharCode(...bytes));
const ascii = (s: string) => [...s].map((c) => c.charCodeAt(0));
const be16 = (n: number) => [(n >>> 8) & 255, n & 255];

/** Um PNG de `largura` × `altura` com `extra` caracteres de corpo (só o cabeçalho importa). */
function pngGrande(largura: number, altura: number, extra: number): string {
  const be = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  const cabecalho = [
    137,
    ...ascii('PNG'),
    13,
    10,
    26,
    10,
    0,
    0,
    0,
    13,
    ...ascii('IHDR'),
    ...be(largura),
    ...be(altura),
  ];
  return `data:image/png;base64,${base64(cabecalho)}${'A'.repeat(extra)}`;
}

/** Um JPEG sintético com segmento APP0/EXIF opcional antes do marcador SOF (`0xc0`, `0xc1` ou `0xc2`). */
function jpegComSof(marcadorSof: number, largura: number, altura: number, preenchimentoApp = 0): string {
  const app0 = [0xff, 0xe0, ...be16(2 + preenchimentoApp), ...Array<number>(preenchimentoApp).fill(0)];
  const sof = [0xff, marcadorSof, ...be16(11), 8, ...be16(altura), ...be16(largura), 1, 1, 0x11, 0];
  const eoi = [0xff, 0xd9];
  return `data:image/jpeg;base64,${base64([0xff, 0xd8, ...app0, ...sof, ...eoi])}`;
}

describe('medirFotoV2', () => {
  it('mede WebP (com e sem perda, e o estendido), PNG e JPEG (SOF0/SOF1/SOF2)', () => {
    expect(medirFotoV2(WEBP_1X1)).toEqual({ ok: true, valor: { bytes: 44, largura: 1, altura: 1 } });
    expect(medirFotoV2(WEBP_SEM_PERDA_1X1)).toEqual({ ok: true, valor: { bytes: 34, largura: 1, altura: 1 } });
    expect(medirFotoV2(PNG_1X1)).toEqual({ ok: true, valor: { bytes: 70, largura: 1, altura: 1 } });
    const vp8x = [...ascii('RIFF'), 0, 0, 0, 0, ...ascii('WEBPVP8X'), 10, 0, 0, 0, 0, 0, 0, 0];
    const estendido = `data:image/webp;base64,${base64([...vp8x, 87, 2, 0, 143, 1, 0, 0, 0])}`;
    expect(medirFotoV2(estendido)).toMatchObject({ ok: true, valor: { largura: 600, altura: 400 } });
    expect(medirFotoV2(pngGrande(600, 450, 400))).toMatchObject({ ok: true, valor: { largura: 600, altura: 450 } });

    expect(medirFotoV2(jpegComSof(0xc0, 600, 450, 16))).toMatchObject({
      ok: true,
      valor: { largura: 600, altura: 450 },
    });
    expect(medirFotoV2(jpegComSof(0xc1, 320, 240, 120))).toMatchObject({
      ok: true,
      valor: { largura: 320, altura: 240 },
    });
    // SOF2 após segmento APP maior que 4096 chars de base64
    expect(medirFotoV2(jpegComSof(0xc2, 480, 360, 4096))).toMatchObject({
      ok: true,
      valor: { largura: 480, altura: 360 },
    });
  });

  it('recusa outro formato, cabeçalho estranho, JPEG truncado/inválido, medida zero e foto acima de 300 KB', () => {
    const recusa = (motivo: string) => ({ ok: false, erro: { codigo: 'catalogo.fotoInvalida', detalhes: { motivo } } });
    expect(medirFotoV2('https://exemplo.test/foto.jpg')).toMatchObject(recusa('formato'));
    expect(medirFotoV2('data:image/jpeg;base64,/9j/4AAQ')).toMatchObject(recusa('formato'));
    expect(medirFotoV2(`data:image/jpeg;base64,${base64([0x00, 0xd8, 0xff, 0xc0])}`)).toMatchObject(recusa('formato'));
    expect(medirFotoV2(`data:image/jpeg;base64,${base64([0xff, 0xd8, 0xff, 0xda, 0, 8])}`)).toMatchObject(
      recusa('formato'),
    );
    expect(medirFotoV2(`data:image/jpeg;base64,${base64([0xff, 0xd8, 0xff, 0xe0, 0, 1])}`)).toMatchObject(
      recusa('formato'),
    );
    expect(medirFotoV2(jpegComSof(0xc0, 0, 100))).toMatchObject(recusa('formato'));
    expect(medirFotoV2(`data:image/png;base64,${base64(ascii('nada aqui de PNG, só texto qualquer!'))}`)).toMatchObject(
      recusa('formato'),
    );
    const riffOutro = `data:image/webp;base64,${base64([...ascii('RIFF'), 0, 0, 0, 0, ...ascii('WEBPABCD'), 0, 0, 0, 0])}`;
    expect(medirFotoV2(riffOutro)).toMatchObject(recusa('formato'));
    expect(medirFotoV2(pngGrande(0, 10, 4))).toMatchObject(recusa('formato'));
    expect(medirFotoV2(pngGrande(10, 10, 410_000))).toMatchObject(recusa('tamanho'));
  });

  it('miniatura: a dada se couber, senão a foto se couber, senão nenhuma', () => {
    const grande = pngGrande(600, 600, CARACTERES_DA_MINIATURA);
    expect(miniaturaDaFoto(grande, WEBP_1X1)).toBe(WEBP_1X1);
    expect(miniaturaDaFoto(PNG_1X1, grande)).toBe(PNG_1X1);
    expect(miniaturaDaFoto(grande, null)).toBeNull();
  });
});
