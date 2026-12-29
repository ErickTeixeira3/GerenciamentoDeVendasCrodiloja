// A exportação que não saiu (F14-T05, AF-31): diz a coleção que não pôde ser lida e de qual loja, com o motivo.
import type { ErroApp } from '@plataforma/dominio/erros';
import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';

export function erroDaExportacao(
  erro: ErroApp,
  lojas: readonly { readonly id: string; readonly nome: string }[],
): string {
  const chave = erro.detalhes?.['colecao'];
  if (typeof chave !== 'string') return mensagemDoErro(erro);
  const nome = chave.split('/').pop() ?? chave;
  const lojaId = erro.detalhes?.['lojaId'];
  const loja = typeof lojaId === 'string' ? (lojas.find((l) => l.id === lojaId)?.nome ?? lojaId) : null;
  return t('empresa.exportacao.erroNaColecao', {
    colecao: loja ? `${nome} (${loja})` : nome,
    mensagem: mensagemDoErro(erro),
  });
}
