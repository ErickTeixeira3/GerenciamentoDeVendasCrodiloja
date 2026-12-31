// Documento gravado por uma versão mais nova do app (F15-T05.g, AF-78; D-64, plano §5.1): a `schemaVersao` dele passa
// da que a coleção declara. A leitura conferida o marca, e a base da gravação recusa editá-lo ou excluí-lo: ele é só
// leitura até o aparelho atualizar. Gravar por cima misturaria os dois formatos no mesmo documento.
import type { Dados } from '../aplicacao/unidadeDeTrabalho';

/** O código da recusa; a tela pede a atualização do app. */
export const DOCUMENTO_DE_VERSAO_NOVA = 'documento.versaoNova';

const DE_VERSAO_NOVA = new WeakSet<object>();

export const marcarDeVersaoNova = (dados: Dados): void => void DE_VERSAO_NOVA.add(dados);

export const ehDeVersaoNova = (dados: Dados): boolean => DE_VERSAO_NOVA.has(dados);
