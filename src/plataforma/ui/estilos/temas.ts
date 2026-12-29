// Cores por loja (F5-T01.b; D-53): cada loja escolhe a cor entre opções básicas. Uma opção é um bloco
// `[data-cor='<id>']` em `tokens.css` que troca só os tokens da cor primária, nos dois temas; a `padrao` é a de hoje e
// não troca nada. A escolha da loja é o `marca.tema` do perfil dela (`Lojas/{lojaId}`): desde a F14-T06, a entrada na
// loja o lê e o shell o aplica (`app/layout/useCorDaLoja.ts`). Hoje só a `padrao` existe.
// O tema claro ou escuro continua por aparelho (`data-theme`, SHELL-06).

/** Cor da barra do navegador (`<meta name="theme-color">`) por tema, alinhada a `--bg-main` (F9-T04). */
export const COR_THEME_META: Record<'light' | 'dark', string> = {
  light: '#f8fafc',
  dark: '#0b0f19',
};

/** As opções de cor; uma opção nova entra aqui e com o seu bloco em `tokens.css`. */
export const OPCOES_DE_COR = ['padrao'] as const;
export type OpcaoDeCor = (typeof OPCOES_DE_COR)[number];
export const COR_PADRAO: OpcaoDeCor = 'padrao';

const ehOpcao = (id: string): id is OpcaoDeCor => (OPCOES_DE_COR as readonly string[]).includes(id);

/** A opção pedida, se existir; senão a padrão (uma loja com uma opção que deixou de existir não fica sem cor). */
export const opcaoDeCor = (id: string | null | undefined): OpcaoDeCor => (id && ehOpcao(id) ? id : COR_PADRAO);

/** Aplica a cor da loja na raiz do documento (`data-cor`) e devolve a opção aplicada. */
export function aplicarCorDaLoja(raiz: HTMLElement, id: string | null | undefined): OpcaoDeCor {
  const opcao = opcaoDeCor(id);
  raiz.dataset['cor'] = opcao;
  return opcao;
}
