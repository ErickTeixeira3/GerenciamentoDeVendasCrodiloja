// Ids de documento (F2-T02; plano §5.1). Validação usada para conferir ids guardados no aparelho (M15, F4-T01)
// e ids que entram em caminhos (F3-T08). Gerar ids é da porta `GeradorDeId` (plataforma/aplicacao, F3-T09).

const BYTES_MAXIMOS = 1500;

/** O texto pode ser o id de um documento do Firestore? (não vazio, sem "/", sem ".", ".." nem `__…__`, até 1500 bytes) */
export function ehIdDeDocumento(id: unknown): id is string {
  if (typeof id !== 'string' || id.length === 0 || id.includes('/')) return false;
  if (id === '.' || id === '..' || /^__.*__$/.test(id)) return false;
  return new TextEncoder().encode(id).length <= BYTES_MAXIMOS;
}

/** Código curto de exibição: os 6 primeiros caracteres do id, em maiúsculas (plano §5.2, `codigo`). */
export function codigoCurto(id: string): string {
  return id.slice(0, 6).toUpperCase();
}
