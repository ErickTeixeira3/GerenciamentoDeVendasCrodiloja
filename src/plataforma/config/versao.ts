// Versão do app exibida na tela (F0-T14). Vem do build (scripts/build/versao.mjs → VITE_APP_VERSION).

/** Texto mostrado ao usuário, como `v0.0.0+c37a1fd`. */
export function rotuloDaVersao(versao: string | undefined): string {
  return versao ? `v${versao}` : 'versão desconhecida';
}

export const VERSAO_DO_APP = rotuloDaVersao(import.meta.env.VITE_APP_VERSION);

/** Versão gravada nas vendas e no histórico (F3-T07), como `0.0.0+c37a1fd`: o commit do build que gravou. */
export function versaoGravada(versao: string | undefined): string {
  return versao || 'desconhecida';
}

export const VERSAO_GRAVADA = versaoGravada(import.meta.env.VITE_APP_VERSION);
