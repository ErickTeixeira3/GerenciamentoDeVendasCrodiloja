// Acessibilidade nos testes de componente (F5-T02; DoD-20): o axe-core sobre o DOM do jsdom, sem violação séria nem
// crítica. Ficam de fora o contraste de cores (o jsdom não calcula estilos; é medido no navegador, F9-T07) e as regras
// da página inteira (título e idioma do documento), que o `index.html` cumpre (SHELL-14).
import axe from 'axe-core';

/** As violações sérias e críticas de `raiz` (padrão: o documento), com a regra e o 1º alvo de cada uma. */
export async function violacoesGraves(raiz: Element | Document = document): Promise<string[]> {
  const resultado = await axe.run(raiz, {
    rules: {
      'color-contrast': { enabled: false },
      'document-title': { enabled: false },
      'html-has-lang': { enabled: false },
    },
  });
  return resultado.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ') ?? ''}`);
}
