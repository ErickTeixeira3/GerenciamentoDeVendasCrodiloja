// A configuração global do app (F4-T03.d; D-44): `Sistema/app`, escrito só por scripts e lido por qualquer conta
// logada. Hoje, só a versão mínima do app, que o VersionGate compara com a do aparelho.

export interface ConfiguracaoDoSistema {
  /** A menor versão do app que pode usar o banco (`1.2.3`); `null` = sem mínimo. */
  readonly versaoMinimaApp: string | null;
}

export interface RepositorioDoSistema {
  /** Ouve `Sistema/app`; sem o documento, `null`. O erro chega como veio (o gate não bloqueia por ele). */
  ouvir(aoMudar: (configuracao: ConfiguracaoDoSistema | null) => void, aoFalhar: (erro: unknown) => void): () => void;
}

const NUCLEO_DA_VERSAO = /^v?(\d+)\.(\d+)\.(\d+)(?:[+-].*)?$/;

/** Compara `maior.menor.correção` (ignora o `+commit` do build): negativo, zero ou positivo; `null` se não lê. */
export function compararVersoes(a: string, b: string): number | null {
  const pa = NUCLEO_DA_VERSAO.exec(a.trim());
  const pb = NUCLEO_DA_VERSAO.exec(b.trim());
  if (!pa || !pb) return null;
  for (let i = 1; i <= 3; i++) {
    const diferenca = Number(pa[i]) - Number(pb[i]);
    if (diferenca !== 0) return diferenca;
  }
  return 0;
}

export type DecisaoDeVersao = 'liberado' | 'atualizar';

/**
 * O VersionGate (F4-T03.d; D-44) só bloqueia com rede e com a versão do aparelho menor que a mínima. Sem rede, sem o
 * documento, sem mínimo ou com uma versão que não se lê, libera: a venda sem rede continua (A6).
 */
export function decidirVersao(
  versaoDoApp: string,
  configuracao: ConfiguracaoDoSistema | null,
  online: boolean,
): DecisaoDeVersao {
  if (!online || !configuracao?.versaoMinimaApp) return 'liberado';
  const comparacao = compararVersoes(versaoDoApp, configuracao.versaoMinimaApp);
  return comparacao !== null && comparacao < 0 ? 'atualizar' : 'liberado';
}
