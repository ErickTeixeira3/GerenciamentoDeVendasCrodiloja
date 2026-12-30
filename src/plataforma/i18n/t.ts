// O `t()` dos textos (F4-T07.a; D-67, E-23): busca a chave no catálogo e preenche os parâmetros `{nome}`. Sem a
// chave, devolve a própria chave, para o texto que falta aparecer na tela e no teste, em vez de sumir. Até a F6, o
// catálogo é sempre o pt-BR (a localidade da loja vem do perfil dela).
import { CATALOGO_PT_BR } from './catalogo.pt-BR';

export type ParametrosDoTexto = Readonly<Record<string, string | number>>;

export type Tradutor = (chave: string, parametros?: ParametrosDoTexto) => string;

const PARAMETRO = /\{(\w+)\}/g;

/** Preenche `{nome}` com o parâmetro; um parâmetro que não veio fica como está. */
export function preencher(texto: string, parametros: ParametrosDoTexto = {}): string {
  return texto.replace(PARAMETRO, (inteiro, nome: string) =>
    Object.hasOwn(parametros, nome) ? String(parametros[nome]) : inteiro,
  );
}

export function criarTradutor(catalogo: Readonly<Record<string, string>>): Tradutor {
  return (chave, parametros) => (Object.hasOwn(catalogo, chave) ? preencher(catalogo[chave]!, parametros) : chave);
}

/** Se o catálogo pt-BR tem o texto da chave. */
export const temTexto = (chave: string): boolean => Object.hasOwn(CATALOGO_PT_BR, chave);

export const t: Tradutor = criarTradutor(CATALOGO_PT_BR);

/** O nome de um botão que se repete numa lista, para o leitor de tela: a ação e o item ("Editar: Chaveiro"). */
export const acaoDoItem = (acao: string, nome: string): string => t('comum.acaoDoItem', { acao, nome });
