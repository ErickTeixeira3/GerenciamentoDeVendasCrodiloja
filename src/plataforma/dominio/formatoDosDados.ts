// O formato geral dos dados de uma empresa (D-64; F6-T01.a; F14-T01, AF-26): `Empresas/{empresaId}.formatoDosDados`,
// que sobe só numa migração grande da empresa inteira. A `schemaVersao` de cada documento é outra coisa: o formato
// daquele documento, convertido na leitura (`plataforma/infra/esquemas/formato.ts`).

/** O formato que este app grava numa empresa nova. */
export const FORMATO_DOS_DADOS = 2;

/** Os formatos que este app abre. Numa migração grande, a versão do app que a acompanha passa a abrir os dois. */
const FORMATOS_CONHECIDOS: readonly number[] = [FORMATO_DOS_DADOS];

/** O app só abre uma empresa num formato que conhece (plano §5.1); sem o campo, o formato é desconhecido. */
export const formatoConhecido = (formato: unknown): boolean =>
  typeof formato === 'number' && FORMATOS_CONHECIDOS.includes(formato);
