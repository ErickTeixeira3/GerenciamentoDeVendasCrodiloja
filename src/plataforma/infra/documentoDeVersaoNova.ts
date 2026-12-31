// Documento gravado por uma versão mais nova do app (F15-T05.g, AF-78; D-64, plano §5.1): a `schemaVersao` dele passa
// da que a coleção declara. A leitura conferida o marca, e a base da gravação recusa editá-lo ou excluí-lo: ele é só
// leitura até o aparelho atualizar. Gravar por cima misturaria os dois formatos no mesmo documento.
import type { Alvo, Dados } from '../aplicacao/unidadeDeTrabalho';
import { erroApp } from '../dominio/erros';

/** O código da recusa; a tela pede a atualização do app. */
const DOCUMENTO_DE_VERSAO_NOVA = 'documento.versaoNova';

const DE_VERSAO_NOVA = new WeakSet<object>();

export const marcarDeVersaoNova = (dados: Dados): void => void DE_VERSAO_NOVA.add(dados);

/** Lança a recusa se o documento lido é de uma versão mais nova: quem grava por cima chama antes (F15-T05.h). */
export function recusarVersaoNova(alvo: Alvo, anterior: Dados): void {
  if (!DE_VERSAO_NOVA.has(anterior)) return;
  throw erroApp(DOCUMENTO_DE_VERSAO_NOVA, { detalhes: { ...alvo, schemaVersao: anterior['schemaVersao'] } });
}
