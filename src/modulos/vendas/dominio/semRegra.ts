// O "faturamento sem a regra da origem" (VENHIS-05; F7-T06, F11-T06; D-13, D-18, D-68, AF-07): uma conta só, usada
// pelo histórico (o cálculo local) e pelos resumos do dia, para os dois caminhos darem o mesmo número.
// - É a do v1 (`VendasList.jsx`, `getSaleOriginRuleDifference`): `total + Σ(tabela − praticado)`, sobre o retrato
//   gravado (D-13);
// - com a correção da F7-T06: só vale quando a regra baixou o preço. Na venda inteira, quando alguma linha ficou mais
//   barata e o resultado passa do total; na linha, só a diferença positiva.

/** O que a conta lê de uma linha gravada, em centavos. */
export interface LinhaParaSemRegra {
  /** O preço de tabela gravado vezes a quantidade. */
  readonly tabelaCentavos: number;
  /** O subtotal praticado da linha (o preço cobrado vezes a quantidade, antes do desconto). */
  readonly praticadoCentavos: number;
  /** O total da linha, depois do desconto alocado. */
  readonly totalCentavos: number;
}

/** Uma linha (os KPIs com filtro de categoria ou coleção, e as fatias de categoria e de coleção dos resumos). */
export const semRegraDaLinha = (linha: LinhaParaSemRegra): number =>
  linha.totalCentavos + Math.max(0, linha.tabelaCentavos - linha.praticadoCentavos);

/** A venda inteira (os KPIs sem filtro de categoria e coleção, e os totais e as fatias da venda dos resumos). */
export function semRegraDaVenda(
  totalCentavos: number,
  linhas: readonly Pick<LinhaParaSemRegra, 'tabelaCentavos' | 'praticadoCentavos'>[],
): number {
  let diferenca = 0;
  let algumaMaisBarata = false;
  for (const l of linhas) {
    diferenca += l.tabelaCentavos - l.praticadoCentavos;
    if (l.tabelaCentavos > l.praticadoCentavos) algumaMaisBarata = true;
  }
  const semRegra = Math.max(0, totalCentavos + diferenca);
  return algumaMaisBarata && semRegra > totalCentavos ? semRegra : totalCentavos;
}
