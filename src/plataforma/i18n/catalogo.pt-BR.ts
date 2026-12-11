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
  'erro.aparelho.enviosPendentes':
    'Há vendas ou alterações ainda não enviadas. Conecte-se à internet e espere o envio antes de sair.',
  'erro.aparelho.cacheEmUso': 'O app está aberto em outra aba deste aparelho. Feche as outras abas e tente de novo.',
  // Shell (F4-T07.c): carregamento, barra, seletor de origem, tema, gates e login
  'shell.carregando': 'Carregando {sistema}...',
  'shell.aba.pdv': 'PDV',
  'shell.aba.vendas': 'Vendas',
  'shell.aba.produtos': 'Produtos',
  'shell.aba.regras': 'Regras de Preço',
  'shell.tema.paraClaro': 'Mudar para Modo Claro',
  'shell.tema.paraEscuro': 'Mudar para Modo Escuro',
  'shell.sair.titulo': 'Sair ({email})',
  'shell.sair.confirmar.titulo': 'Sair do Sistema',
  'shell.sair.confirmar.mensagem': 'Deseja realmente sair da sua conta?',
  'shell.sair.confirmar.sim': 'Sim, sair',
  'shell.sair.confirmar.nao': 'Cancelar',
  'shell.origem.rotulo': 'Origem:',
  'shell.origem.criarPrimeira': '+ Criar 1ª Origem',
  'shell.origem.adicionar': 'Adicionar nova origem',
  'shell.erroNaSecao.titulo': 'Algo deu errado na tela {secao}.',
  'shell.erroNaSecao.mensagem':
    'As outras telas continuam funcionando. Tente de novo; se o erro continuar, recarregue a página.',
  'shell.erroNaSecao.tentar': 'Tentar de novo',
  'shell.versao.titulo': 'Atualização necessária',
  'shell.versao.mensagem': 'Esta versão do app ({atual}) é anterior à mínima ({minima}). Atualize para continuar.',
  'shell.versao.atualizar': 'Atualizar agora',
  // EmpresaLojaGate (F4-T06.a)
  'shell.gate.escolher.titulo': 'Escolha a loja',
  'shell.gate.escolher.mensagem': 'Esta conta participa de mais de uma loja. Em qual você quer entrar?',
  'shell.gate.loja': '{empresa} · {loja}',
  'shell.gate.semAcesso.titulo': 'Sem acesso',
  'shell.gate.semAcesso.mensagem':
    'A conta {email} não participa de nenhuma loja. Peça acesso a quem administra a empresa.',
  'shell.gate.falha.titulo': 'Não foi possível carregar as lojas da conta',
  'shell.gate.falha.mensagem': 'Verifique a conexão e tente de novo.',
  'shell.gate.tentar': 'Tentar de novo',
  'shell.gate.sair': 'Sair',
  // Conta no aparelho (F4-T06.b)
  'shell.aparelho.falha.titulo': 'Não foi possível preparar o aparelho para esta conta',
  'login.email': 'E-mail',
  'login.senha': 'Senha',
  'login.emailExemplo': 'seu.email@exemplo.com',
  'login.preencha': 'Por favor, preencha o e-mail e a senha.',
  'login.entrando': 'Entrando...',
  'login.entrar': 'Entrar no Sistema',
  'comum.busca.limpar': 'Limpar busca',
};
