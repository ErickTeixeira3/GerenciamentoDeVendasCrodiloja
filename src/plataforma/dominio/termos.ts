// Termos de uso e política de privacidade (F8-T13; D-49; plano §5.2): controle de versões aceitas por usuário.
// Os textos finais dos documentos são fornecidos pelo titular do produto; aqui fica o mecanismo de versionamento e aceite.
export interface DocumentoLegal {
  readonly documento: string;
  readonly versao: string;
  readonly tituloChave: string;
  readonly resumoChave: string;
}

export interface AceiteDeTermo {
  readonly documento: string;
  readonly versao: string;
  readonly em: Date;
}

export const DOCUMENTOS_LEGAIS_ATUAIS: readonly DocumentoLegal[] = [
  {
    documento: 'termos_uso',
    versao: '1.0',
    tituloChave: 'termos.uso.titulo',
    resumoChave: 'termos.uso.conteudo',
  },
  {
    documento: 'politica_privacidade',
    versao: '1.0',
    tituloChave: 'termos.privacidade.titulo',
    resumoChave: 'termos.privacidade.conteudo',
  },
];

/** Devolve os documentos cuja versão vigente ainda não foi aceita pelo usuário. */
export function termosPendentes(
  aceites: readonly AceiteDeTermo[],
  atuais: readonly DocumentoLegal[] = DOCUMENTOS_LEGAIS_ATUAIS,
): readonly DocumentoLegal[] {
  return atuais.filter((doc) => !aceites.some((a) => a.documento === doc.documento && a.versao === doc.versao));
}

/** Acrescenta os novos aceites preservando o histórico anterior sem duplicar (documento, versao). */
export function registrarAceites(
  anteriores: readonly AceiteDeTermo[],
  documentos: readonly DocumentoLegal[],
  em: Date,
): readonly AceiteDeTermo[] {
  const resultado = [...anteriores];
  for (const doc of documentos) {
    if (!resultado.some((a) => a.documento === doc.documento && a.versao === doc.versao)) {
      resultado.push({ documento: doc.documento, versao: doc.versao, em });
    }
  }
  return resultado;
}
