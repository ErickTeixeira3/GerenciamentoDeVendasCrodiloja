// Auditoria v2 (F6-T02.a; D-69, D-74; plano §5.1 e §5.2): o id de cada registro de auditoria e as alterações de uma
// edição. A auditoria é gravada no mesmo lote da operação, com o id `{Entidade}-{id}-{versao}`, que também é a
// `ultimaOperacao` dos contadores mexidos por ela.

/** `{Entidade}-{id}-{versao}`, como `Venda-abc123-1` (D-69). */
export const idDaAuditoria = (entidade: string, id: string, versao: number): string => `${entidade}-${id}-${versao}`;

export type Alteracoes = Readonly<Record<string, { readonly antes: unknown; readonly depois: unknown }>>;

const igual = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/** Só os campos de `campos` que mudaram em relação a `anterior`, com o antes e o depois (ausente vale `null`). */
export function alteracoesEntre(
  anterior: Readonly<Record<string, unknown>>,
  campos: Readonly<Record<string, unknown>>,
): Alteracoes {
  const alteracoes: Record<string, { antes: unknown; depois: unknown }> = {};
  for (const [campo, depois] of Object.entries(campos)) {
    const antes = anterior[campo] ?? null;
    if (!igual(antes, depois)) alteracoes[campo] = { antes, depois };
  }
  return alteracoes;
}

/** Limite das alterações num registro de auditoria (plano §5.2: até 20 KB). */
export const LIMITE_DAS_ALTERACOES = 20 * 1024;

/** As alterações, ou `null` se passarem do limite (o resumo da auditoria avisa). */
export function alteracoesQueCabem(alteracoes: Alteracoes): Alteracoes | null {
  return new TextEncoder().encode(JSON.stringify(alteracoes)).length <= LIMITE_DAS_ALTERACOES ? alteracoes : null;
}
