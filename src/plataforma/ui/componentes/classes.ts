// Junta as classes de um componente, ignorando as vazias (F5-T02.b).
export function classes(...lista: ReadonlyArray<string | false | null | undefined>): string {
  return lista.filter(Boolean).join(' ');
}
