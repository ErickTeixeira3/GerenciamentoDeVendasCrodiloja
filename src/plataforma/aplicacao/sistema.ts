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
