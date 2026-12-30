// Textos das correções da Fase 15 (F15-T05.d): a atualização do app instalado (AF-64), a troca de loja (AF-70), o
// período vazio do histórico e os textos que estavam fora do catálogo (AF-69; D-67).
export const TEXTOS_FASE_15: Readonly<Record<string, string>> = {
  'shell.versao.atualizando': 'Atualizando...',
  'shell.trocarDeLoja': 'Trocar de loja',
  'shell.sincronia.falha':
    'Falha ao sincronizar os dados ({colecao}: {codigo}). Os dados na tela podem estar incompletos ou desatualizados. Recarregue a página; se o aviso continuar, fale com o administrador.',
  'shell.colecao.categorias': 'Categorias',
  'shell.colecao.colecoes': 'Coleções',
  'shell.colecao.origens': 'Origens',
  'shell.colecao.depositos': 'Depósitos',
  'shell.colecao.produtos': 'Produtos',
  'shell.colecao.regras': 'Regras de Preço',
  'shell.colecao.promocoes': 'Promoções',
  'shell.colecao.formas': 'Formas de Pagamento',
  'comum.confirmacao.titulo': 'Confirmação',
  'comum.confirmacao.mensagem': 'Tem certeza que deseja prosseguir?',
  'comum.confirmacao.confirmar': 'Confirmar',
  'comum.confirmacao.cancelar': 'Cancelar',
  'comum.imagem.arquivoInvalido': 'Arquivo inválido.',
  'comum.imagem.erroAoLer': 'Erro ao ler imagem.',
  'comum.imagem.erroAoProcessar': 'Erro ao processar imagem.',
  'comum.imagem.erroNoCanvas': 'Erro no canvas.',
  'vendas.historico.nenhumaNoPeriodo': 'Nenhuma venda nos últimos {dias} dias',
  'vendas.historico.nenhumaNoPeriodoDica':
    'Faça uma venda na aba PDV ou mude o início do período para ver as vendas mais antigas.',
  'equipe.convite.situacao.pendente': 'Pendente',
  'equipe.convite.situacao.aceito': 'Aceito',
  'equipe.convite.situacao.expirado': 'Expirado',
  'equipe.convite.situacao.cancelado': 'Cancelado',
  'admin.empresa.lojaPadrao': 'Principal',
  'admin.empresa.titularPadrao': 'Titular',
};
