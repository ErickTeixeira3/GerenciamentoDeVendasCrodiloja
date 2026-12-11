// Regras do check:estilos (F5-T01.b, DoD-13), sem efeito ao importar: o script e o teste usam as mesmas.

export const COR = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\(\s*\d/g;

/** O texto entre as chaves que abrem em `inicio` e a que as fecha. */
function blocoDesde(/** @type {string} */ texto, /** @type {number} */ inicio) {
  let nivel = 0;
  for (let i = inicio; i < texto.length; i++) {
    if (texto[i] === '{') nivel++;
    else if (texto[i] === '}' && --nivel === 0) return texto.slice(inicio + 1, i);
  }
  return texto.slice(inicio + 1);
}

/** Quantos `style={…}` não são um objeto só com propriedades customizadas. */
export function contarEstilosFixos(/** @type {string} */ texto) {
  let total = 0;
  for (const achado of texto.matchAll(/\bstyle=\{/g)) {
    const dentro = blocoDesde(texto, (achado.index ?? 0) + 'style='.length).trim();
    if (!dentro.startsWith('{')) {
      total++;
      continue;
    }
    const objeto = blocoDesde(dentro, 0);
    const chaves = [...objeto.matchAll(/(?:^|[,{])\s*(['"]?)([\w-]+)\1\s*:/g)].map((m) => m[2] ?? '');
    if (/\.\.\./.test(objeto) || chaves.length === 0 || chaves.some((c) => !c.startsWith('--'))) total++;
  }
  return total;
}

export const contarCores = (/** @type {string} */ texto) => (texto.match(COR) ?? []).length;
