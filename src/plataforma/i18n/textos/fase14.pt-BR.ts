// Textos das correções da Fase 14: a empresa num formato que esta versão do app não abre (F14-T01) e as leituras que
// falham, com o motivo (F14-T05), e a venda num estado que esta versão do app não conhece (F14-T06).
export const TEXTOS_FASE_14: Readonly<Record<string, string>> = {
  'erro.empresa.formatoDesconhecido':
    'Os dados desta empresa estão num formato que esta versão do app não abre. Feche e abra o app de novo para atualizá-lo e, se continuar, fale com o administrador.',
  'erro.vendas.statusDesconhecido':
    'Esta venda está num estado que esta versão do app não conhece e não pode ser editada. Feche e abra o app de novo para atualizá-lo.',
  'vendas.historico.erroDaLista': 'Não foi possível carregar as vendas: {mensagem}',
  'vendas.historico.erroDosIndicadores': 'Não foi possível calcular os indicadores: {mensagem}',
  'comum.tentarDeNovo': 'Tentar de novo',
  'catalogo.foto.erroAoCarregar': 'Não foi possível carregar a foto: {mensagem}',
  'estoque.movimentos.erro': 'Não foi possível carregar os movimentos: {mensagem}',
  'admin.erroAoCarregar': 'Não foi possível carregar o painel: {mensagem}',
  'equipe.erroAoCarregar': 'Não foi possível carregar a equipe: {mensagem}',
  'equipe.linkNaoCopiado': 'Não foi possível copiar o link. Copie-o daqui: {url}',
  'empresa.erroAoCarregar': 'Não foi possível carregar os dados da empresa: {mensagem}',
  'empresa.exportacao.erroNaColecao': 'A exportação não saiu: não foi possível ler {colecao}. {mensagem}',
};
