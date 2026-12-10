// Textos dos erros esperados, em pt-BR (F3-T01; D-72). É o começo do catálogo de textos: a F4-T07 o leva para o
// `t(codigo)`, sem mudar os textos. Os de login são os de hoje (LoginScreen, SHELL-24).
import { ehErroApp } from '../dominio/erros';

export const TEXTOS_DOS_ERROS: Readonly<Record<string, string>> = {
  'acesso.negado': 'Sem permissão para esta operação. Se continuar, fale com o administrador.',
  'sessao.expirada': 'Sua sessão expirou. Saia e entre de novo.',
  'concorrencia.conflito': 'Os dados mudaram em outro aparelho. Confira e tente de novo.',
  'rede.indisponivel': 'Falha de conexão. Verifique sua internet.',
  'cota.esgotada': 'O limite diário de uso do banco de dados foi atingido. Tente de novo mais tarde.',
  'documento.inexistente': 'O registro não foi encontrado. Ele pode ter sido excluído.',
  'dados.invalidos': 'Dados inválidos para gravar.',
  'documento.existente': 'Já existe um registro com este identificador. Tente de novo.',
  'vendas.naoEncontrada': 'Venda não encontrada.',
  'vendas.jaCancelada':
    'Esta venda já foi cancelada (em outro aparelho ou por outra pessoa). O estoque não foi estornado de novo.',
  'vendas.canceladaNaoEdita':
    'Esta venda foi cancelada (em outro aparelho ou por outra pessoa) e não pode mais ser editada.',
  'lote.grandeDemais': 'Operação grande demais para gravar de uma vez. Divida em partes menores.',
  'login.credenciaisInvalidas': 'E-mail ou senha incorretos.',
  'login.emailInvalido': 'E-mail inválido.',
  'login.contaDesativada': 'Esta conta está desativada.',
  'login.muitasTentativas': 'Muitas tentativas sem sucesso. Aguarde um momento.',
};

/** Texto do código, ou `undefined` se o código não tiver texto (a tela decide o que mostrar). */
export function textoDoErro(codigo: string): string | undefined {
  return TEXTOS_DOS_ERROS[codigo];
}

/**
 * Mensagem de um erro para a tela: o texto do código do app, quando há; senão a mensagem original, como hoje
 * (erros escritos pelo próprio app, como "Esta venda já foi cancelada…", já vêm em português).
 */
export function mensagemDoErro(erro: unknown): string {
  if (ehErroApp(erro)) {
    const texto = textoDoErro(erro.codigo);
    if (texto) return texto;
    if (erro.causa instanceof Error) return erro.causa.message;
    return typeof erro.causa === 'string' ? erro.causa : erro.codigo;
  }
  if (erro instanceof Error) return erro.message;
  return String(erro);
}

const CODIGOS_COM_TEXTO_NO_LOGIN = new Set([
  'login.credenciaisInvalidas',
  'login.muitasTentativas',
  'rede.indisponivel',
]);

/**
 * Mensagem do login (SHELL-24), como hoje: credenciais inválidas, muitas tentativas e falha de rede têm texto próprio;
 * o resto (e-mail inválido, conta desativada…) mostra "Erro ao entrar: " e a mensagem original do Firebase.
 */
export function mensagemDoLogin(erro: unknown): string {
  const texto = ehErroApp(erro) && CODIGOS_COM_TEXTO_NO_LOGIN.has(erro.codigo) ? textoDoErro(erro.codigo) : undefined;
  if (texto) return texto;
  const causa = ehErroApp(erro) ? erro.causa : erro;
  const mensagem = typeof causa === 'object' && causa !== null && 'message' in causa ? causa.message : causa;
  return `Erro ao entrar: ${String(mensagem)}`;
}
