// Textos dos erros esperados, em pt-BR (F3-T01; D-72). Desde a F4-T07.a, os textos estão no catálogo
// (`catalogo.pt-BR.ts`, chaves `erro.<código>`) e saem pelo `t()`, sem mudar. Os de login são os de hoje (LoginScreen, SHELL-24).
import { ehErroApp } from '../dominio/erros';
import { CATALOGO_PT_BR } from './catalogo.pt-BR';
import { t, temTexto } from './t';

const PREFIXO = 'erro.';

/** Os textos dos códigos de erro, lidos do catálogo (chaves `erro.<código>`, F4-T07.a). */
export const TEXTOS_DOS_ERROS: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(CATALOGO_PT_BR)
    .filter(([chave]) => chave.startsWith(PREFIXO))
    .map(([chave, texto]) => [chave.slice(PREFIXO.length), texto]),
);

/** Texto do código, ou `undefined` se o código não tiver texto (a tela decide o que mostrar). */
export function textoDoErro(codigo: string): string | undefined {
  return temTexto(PREFIXO + codigo) ? t(PREFIXO + codigo) : undefined;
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
