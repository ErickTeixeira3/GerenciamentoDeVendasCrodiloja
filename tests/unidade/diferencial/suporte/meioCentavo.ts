// Detecção do único caso de diferença aceito nos diferenciais da F2: o valor exato cai em meio centavo, e o float do
// código de hoje às vezes arredonda para baixo, enquanto o domínio arredonda para cima (plano §5.6).
import type { LinhaParaPromocao, Promocao } from '../../../../src/modulos/promocoes/publico/dominio';

/** O valor exato do desconto da promoção cai em meio centavo? (o único caso de diferença aceito) */
export function caiEmMeioCentavo(p: Promocao, linhas: readonly LinhaParaPromocao[]): boolean {
  if (p.desconto.modo !== 'percentual') return false;
  const doAlvo = linhas.filter((l) =>
    p.tipoAlvo === 'geral'
      ? true
      : p.tipoAlvo === 'produto'
        ? p.alvoIds.includes(l.produtoId)
        : p.alvoIds.includes((p.tipoAlvo === 'categoria' ? l.categoriaId : l.colecaoId) ?? ''),
  );
  const q = doAlvo.reduce((t, l) => t + l.quantidade, 0);
  const s = doAlvo.reduce((t, l) => t + l.subtotalCentavos, 0);
  const m = p.quantidadeMinima;
  const [num, den] =
    p.modoAplicacao === 'lote' ? [s * m * Math.floor(q / m) * p.desconto.bp, q * 10_000] : [s * p.desconto.bp, 10_000];
  return (num % den) * 2 === den;
}

/** `base × bp / 10.000` cai exatamente em meio centavo? */
export const percentualCaiEmMeioCentavo = (base: number, bp: number): boolean => ((base * bp) % 10_000) * 2 === 10_000;
