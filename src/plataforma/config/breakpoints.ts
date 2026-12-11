// Pontos de quebra do layout (F5-T01.b; DoD-13), num lugar só. São os de hoje, sem mudança: o CSS não lê constantes,
// então as `@media` dos arquivos de estilo escrevem os mesmos números, e `breakpoints.test.ts` confere que nenhum
// arquivo usa outro valor.
//
// - Largura de tablet: a partir de 900 px (tablet deitado e computador); até 899 px, celular e tablet em pé.
// - Celular deitado: paisagem com até 550 px de altura e até 1050 px de largura (o cabeçalho pode se esconder).
// - Altura baixa: até 520 px (a barra fica mais justa).
export const BREAKPOINTS = {
  larguraTablet: 900,
  alturaCelularDeitado: 550,
  larguraCelularDeitado: 1050,
  alturaBaixa: 520,
} as const;

/** Os números que podem aparecer numa `@media`: os pontos acima e o último pixel antes da largura de tablet. */
export const VALORES_DAS_MEDIAS: readonly number[] = [
  BREAKPOINTS.larguraTablet,
  BREAKPOINTS.larguraTablet - 1,
  BREAKPOINTS.alturaCelularDeitado,
  BREAKPOINTS.larguraCelularDeitado,
  BREAKPOINTS.alturaBaixa,
];

export interface Tela {
  readonly largura: number;
  readonly altura: number;
}

/** Celular deitado: a regra do cabeçalho que se esconde (`AppShell` e PDV). */
export const ehCelularDeitado = ({ largura, altura }: Tela): boolean =>
  largura > altura && altura <= BREAKPOINTS.alturaCelularDeitado && largura <= BREAKPOINTS.larguraCelularDeitado;

/** As mesmas regras como consultas de mídia, para o `useMediaQuery` (F5-T02.c). */
export const MEDIAS = {
  tablet: `(min-width: ${String(BREAKPOINTS.larguraTablet)}px)`,
  celularDeitado:
    `(orientation: landscape) and (max-height: ${String(BREAKPOINTS.alturaCelularDeitado)}px)` +
    ` and (max-width: ${String(BREAKPOINTS.larguraCelularDeitado)}px)`,
  /** Layout com painel lateral (o carrinho do PDV): tablet deitado e computador, ou qualquer tela deitada estreita. */
  painelLateral:
    `(min-width: ${String(BREAKPOINTS.larguraTablet)}px),` +
    ` (orientation: landscape) and (max-height: ${String(BREAKPOINTS.alturaCelularDeitado)}px),` +
    ` (orientation: landscape) and (max-width: ${String(BREAKPOINTS.larguraTablet - 1)}px)`,
} as const;
