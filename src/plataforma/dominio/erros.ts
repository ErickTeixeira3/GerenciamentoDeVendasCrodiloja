// Erros como valores (F3-T01; D-72; plano §4.4). Uma falha esperada volta como `Result`, com um `ErroApp` cujo
// `codigo` segue `area.motivo` (ex.: `acesso.negado`, `concorrencia.conflito`). Exceção fica só para bug.
// A infra traduz os códigos do Firebase para estes; a tela mostra o texto do código (hoje `plataforma/i18n/erros`,
// depois `t(codigo)`, F4-T07).

export interface ErroApp {
  readonly codigo: string;
  readonly detalhes?: Readonly<Record<string, unknown>>;
  /** O erro original (do Firebase, por exemplo), para o registro em `ErrosApp`. Nunca é mostrado. */
  readonly causa?: unknown;
}

export type Result<T, E = ErroApp> =
  { readonly ok: true; readonly valor: T } | { readonly ok: false; readonly erro: E };

export const sucesso = <T>(valor: T): Result<T, never> => ({ ok: true, valor });

export const falha = <E = ErroApp>(erro: E): Result<never, E> => ({ ok: false, erro });

export function erroApp(
  codigo: string,
  extras: { readonly detalhes?: Readonly<Record<string, unknown>>; readonly causa?: unknown } = {},
): ErroApp {
  return { codigo, ...extras };
}

/** O valor é um `ErroApp`? (objeto com `codigo` no formato `area.motivo`) */
export function ehErroApp(valor: unknown): valor is ErroApp {
  if (typeof valor !== 'object' || valor === null || !('codigo' in valor)) return false;
  const { codigo } = valor;
  return typeof codigo === 'string' && /^[a-z][\w-]*\.[\w.-]+$/i.test(codigo);
}

/** Código usado quando a causa não tem tradução: a tela mostra a mensagem original. */
export const ERRO_INESPERADO = 'erro.inesperado';

/** O erro capturado como `ErroApp`: o que já é um (a infra traduz os do Firebase) passa; o resto vira inesperado. */
export const comoErroApp = (causa: unknown): ErroApp =>
  ehErroApp(causa) ? causa : erroApp(ERRO_INESPERADO, { causa });

/**
 * Uma leitura que lança como `Result` (F14-T05, AF-31): a falha volta com o motivo, e "não existe" (`null`, vazio)
 * continua sendo um sucesso. Para quem antes fazia `.catch(() => null)`.
 */
export async function resultadoDe<T>(promessa: Promise<T>): Promise<Result<T>> {
  try {
    return sucesso(await promessa);
  } catch (causa) {
    return falha(comoErroApp(causa));
  }
}

/** Uma leitura que precisa achar o documento: "não existe" vira `documento.inexistente`, e a falha passa como veio. */
export const exigirExistente = <T>(lido: Result<T | null>): Result<T> =>
  !lido.ok ? lido : lido.valor !== null ? sucesso(lido.valor) : falha(erroApp('documento.inexistente'));
