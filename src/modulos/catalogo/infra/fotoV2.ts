// A foto do produto na v2 (F6-T02.c, F9-T06; D-21): `FotosProdutos/{produtoId}` guarda a foto (até 300 KB) e o
// produto, só a miniatura (até 11.000 caracteres). A infra não tem canvas para reduzir a imagem: a miniatura vem pronta
// de quem grava ou é a própria foto, se ela couber; senão, fica `null` e o produto só marca `temFoto`. As medidas
// (bytes, largura e altura) saem do cabeçalho do WebP, JPEG ou PNG, os formatos que `converterParaWebp` produz.
import { erroApp, falha, sucesso, type Result } from '@plataforma/dominio/erros';

/** A foto não é um WebP, JPEG ou PNG em data URL, ou passa do limite. `detalhes.motivo`: `formato` ou `tamanho`. */
export const FOTO_INVALIDA = 'catalogo.fotoInvalida';

/** Limites do esquema (`FotosProdutos.bytes` e `dataUrl`, `Produtos.miniatura`). */
export const BYTES_DA_FOTO = 300 * 1024;
const CARACTERES_DA_FOTO = 410_000;
export const CARACTERES_DA_MINIATURA = 11_000;

export interface MedidasDaFoto {
  readonly bytes: number;
  readonly largura: number;
  readonly altura: number;
}

const DATA_URL = /^data:image\/(webp|jpeg|png);base64,([A-Za-z0-9+/]+={0,2})$/;

const u16le = (b: Uint8Array, i: number) => (b[i] ?? 0) | ((b[i + 1] ?? 0) << 8);
const u16be = (b: Uint8Array, i: number) => ((b[i] ?? 0) << 8) | (b[i + 1] ?? 0);
const u24le = (b: Uint8Array, i: number) => u16le(b, i) | ((b[i + 2] ?? 0) << 16);
const u32be = (b: Uint8Array, i: number) =>
  (((b[i] ?? 0) << 24) | ((b[i + 1] ?? 0) << 16) | ((b[i + 2] ?? 0) << 8) | (b[i + 3] ?? 0)) >>> 0;
const texto = (b: Uint8Array, i: number, n: number) => String.fromCharCode(...b.subarray(i, i + n));

function medidasDoJpeg(b: Uint8Array): { largura: number; altura: number } | null {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return null;
  let i = 2;
  while (i < b.length) {
    if (b[i] !== 0xff) return null;
    while (i < b.length && b[i] === 0xff) i++;
    const marcador = b[i];
    if (marcador === undefined) return null;
    i++;
    if (marcador === 0x00 || marcador === 0xd9 || marcador === 0xda) return null;
    if (marcador === 0xd8 || marcador === 0x01 || (marcador >= 0xd0 && marcador <= 0xd7)) continue;
    if (i + 1 >= b.length) return null;
    const comprimento = u16be(b, i);
    if (comprimento < 2) return null;
    if (marcador === 0xc0 || marcador === 0xc1 || marcador === 0xc2) {
      if (comprimento < 8 || i + 6 >= b.length) return null;
      return { largura: u16be(b, i + 5), altura: u16be(b, i + 3) };
    }
    i += comprimento;
  }
  return null;
}

function medidasDoCabecalho(formato: string, b: Uint8Array): { largura: number; altura: number } | null {
  if (formato === 'jpeg') return medidasDoJpeg(b);
  if (formato === 'png') {
    if (texto(b, 1, 3) !== 'PNG' || texto(b, 12, 4) !== 'IHDR') return null;
    return { largura: u32be(b, 16), altura: u32be(b, 20) };
  }
  if (texto(b, 0, 4) !== 'RIFF' || texto(b, 8, 4) !== 'WEBP') return null;
  switch (texto(b, 12, 4)) {
    case 'VP8 ':
      return { largura: u16le(b, 26) & 0x3fff, altura: u16le(b, 28) & 0x3fff };
    case 'VP8L': {
      const [b1, b2, b3, b4] = [b[21] ?? 0, b[22] ?? 0, b[23] ?? 0, b[24] ?? 0];
      return {
        largura: 1 + (((b2 & 0x3f) << 8) | b1),
        altura: 1 + (((b4 & 0x0f) << 10) | (b3 << 2) | ((b2 & 0xc0) >> 6)),
      };
    }
    case 'VP8X':
      return { largura: 1 + u24le(b, 24), altura: 1 + u24le(b, 27) };
    default:
      return null;
  }
}

function decodificarBytes(base64Parte: string): Uint8Array | null {
  try {
    const binario = atob(base64Parte);
    return Uint8Array.from(binario, (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

/** Confere a foto e mede: bytes (do base64) e largura e altura (do cabeçalho). */
export function medirFotoV2(dataUrl: string): Result<MedidasDaFoto> {
  const partes = DATA_URL.exec(dataUrl);
  if (!partes) return falha(erroApp(FOTO_INVALIDA, { detalhes: { motivo: 'formato' } }));
  const [, formato = '', base64 = ''] = partes;
  const preenchimento = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  const bytes = Math.floor((base64.length * 3) / 4) - preenchimento;
  if (bytes > BYTES_DA_FOTO || dataUrl.length > CARACTERES_DA_FOTO) {
    return falha(erroApp(FOTO_INVALIDA, { detalhes: { motivo: 'tamanho', bytes } }));
  }
  const limitePrefixo = formato === 'jpeg' ? 4096 : 64;
  const cabecalho = decodificarBytes(base64.slice(0, limitePrefixo));
  if (!cabecalho) return falha(erroApp(FOTO_INVALIDA, { detalhes: { motivo: 'formato' } }));
  let medidas = medidasDoCabecalho(formato, cabecalho);
  if (!medidas && formato === 'jpeg' && base64.length > limitePrefixo) {
    const completo = decodificarBytes(base64);
    if (completo) medidas = medidasDoCabecalho(formato, completo);
  }
  if (!medidas || medidas.largura < 1 || medidas.altura < 1) {
    return falha(erroApp(FOTO_INVALIDA, { detalhes: { motivo: 'formato' } }));
  }
  return sucesso({ bytes, ...medidas });
}

/** A miniatura do produto: a dada (se couber), senão a própria foto (se couber), senão `null`. */
export function miniaturaDaFoto(foto: string, dada: string | null | undefined): string | null {
  if (dada && dada.length <= CARACTERES_DA_MINIATURA) return dada;
  return foto.length <= CARACTERES_DA_MINIATURA ? foto : null;
}
