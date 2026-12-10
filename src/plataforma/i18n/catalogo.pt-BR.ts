// O catálogo de textos em pt-BR (F4-T07.a; D-67, E-23). As chaves têm um prefixo por área: `erro.` para os códigos
// de erro (antes em `erros.ts`, com os mesmos textos). Cada tela da F5 traz os próprios textos para cá. Um texto pode
// ter parâmetros entre chaves (`{nome}`), que o `t()` preenche.
export const CATALOGO_PT_BR: Readonly<Record<string, string>> = {
  'erro.acesso.negado': 'Sem permissão para esta operação. Se continuar, fale com o administrador.',
  'erro.sessao.expirada': 'Sua sessão expirou. Saia e entre de novo.',
  'erro.concorrencia.conflito': 'Os dados mudaram em outro aparelho. Confira e tente de novo.',
  'erro.rede.indisponivel': 'Falha de conexão. Verifique sua internet.',
  'erro.cota.esgotada': 'O limite diário de uso do banco de dados foi atingido. Tente de novo mais tarde.',
  'erro.documento.inexistente': 'O registro não foi encontrado. Ele pode ter sido excluído.',
  'erro.dados.invalidos': 'Dados inválidos para gravar.',
  'erro.documento.existente': 'Já existe um registro com este identificador. Tente de novo.',
  'erro.vendas.naoEncontrada': 'Venda não encontrada.',
  'erro.vendas.jaCancelada':
    'Esta venda já foi cancelada (em outro aparelho ou por outra pessoa). O estoque não foi estornado de novo.',
  'erro.vendas.canceladaNaoEdita':
    'Esta venda foi cancelada (em outro aparelho ou por outra pessoa) e não pode mais ser editada.',
  'erro.lote.grandeDemais': 'Operação grande demais para gravar de uma vez. Divida em partes menores.',
  'erro.login.credenciaisInvalidas': 'E-mail ou senha incorretos.',
  'erro.login.emailInvalido': 'E-mail inválido.',
  'erro.login.contaDesativada': 'Esta conta está desativada.',
  'erro.login.muitasTentativas': 'Muitas tentativas sem sucesso. Aguarde um momento.',
};
