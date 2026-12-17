// Regras puras do domínio admin (F8-T12; D-71): validação de situações e motivo de acesso da plataforma.
export const SITUACOES_VALIDAS = ['ativa', 'em_teste', 'suspensa', 'encerrada'] as const;
export type SituacaoValida = (typeof SITUACOES_VALIDAS)[number];

export function ehSituacaoValida(valor: string): valor is SituacaoValida {
  return (SITUACOES_VALIDAS as readonly string[]).includes(valor);
}

/** D-71: o acesso do admin da plataforma a uma empresa de cliente exige motivo informado para a auditoria. */
export function validarMotivoDeAcesso(
  motivo: string,
): { readonly ok: true; readonly motivo: string } | { readonly ok: false } {
  const limpo = motivo.trim();
  if (limpo.length < 3) return { ok: false };
  return { ok: true, motivo: limpo.slice(0, 500) };
}
