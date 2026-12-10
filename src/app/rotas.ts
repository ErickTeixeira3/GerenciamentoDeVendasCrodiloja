// Rotas do app (F4-T02; plano §4.6 e §4.7): a empresa e a loja ficam na URL, sob `/e/{empresaId}/l/{lojaId}/`, com uma
// seção por tela (`pdv`, `vendas`, `produtos` e `precos`); fora da loja, `/login` e `/escolher`. Aqui só o texto dos
// caminhos, sem React: o router (`router.tsx`) e o shell usam estas funções. Na F4-T08, cada módulo declara as suas.
import type { EmpresaELoja } from './composicao';

export const SECOES = ['pdv', 'vendas', 'produtos', 'precos'] as const;
export type Secao = (typeof SECOES)[number];
export const SECAO_INICIAL: Secao = 'pdv';

export const CAMINHO_DO_LOGIN = '/login';
export const CAMINHO_DA_ESCOLHA = '/escolher';

export type RotaLida =
  | { readonly tipo: 'login' }
  | { readonly tipo: 'escolher' }
  | { readonly tipo: 'loja'; readonly empresaId: string; readonly lojaId: string; readonly secao: Secao | null }
  | { readonly tipo: 'outra' };

const ehSecao = (texto: string): texto is Secao => (SECOES as readonly string[]).includes(texto);

export const caminhoDaSecao = (onde: EmpresaELoja, secao: Secao): string =>
  `/e/${encodeURIComponent(onde.empresaId)}/l/${encodeURIComponent(onde.lojaId)}/${secao}`;

/** Lê o caminho; numa loja, uma seção desconhecida (ou nenhuma) vem como `null`. */
export function lerRota(caminho: string): RotaLida {
  let partes: string[];
  try {
    partes = caminho.split('/').filter(Boolean).map(decodeURIComponent);
  } catch {
    return { tipo: 'outra' }; // `%` malformado: o shell manda para o PDV, em vez de quebrar
  }
  if (partes.length === 1 && partes[0] === 'login') return { tipo: 'login' };
  if (partes.length === 1 && partes[0] === 'escolher') return { tipo: 'escolher' };
  const [e, empresaId, l, lojaId, secao] = partes;
  if (e === 'e' && l === 'l' && empresaId && lojaId) {
    return { tipo: 'loja', empresaId, lojaId, secao: secao !== undefined && ehSecao(secao) ? secao : null };
  }
  return { tipo: 'outra' };
}

/** As abas das telas antigas e as seções da URL (a aba `regras` é a seção `precos`). */
const ABA_DA_SECAO: Readonly<Record<Secao, string>> = {
  pdv: 'pdv',
  vendas: 'vendas',
  produtos: 'produtos',
  precos: 'regras',
};

export const abaDaSecao = (secao: Secao): string => ABA_DA_SECAO[secao];

export const secaoDaAba = (aba: string): Secao => SECOES.find((s) => ABA_DA_SECAO[s] === aba) ?? SECAO_INICIAL;

/**
 * Para onde ir a partir da rota atual: `null` = fica. Sem conta, só o login; com a sessão aberta, a seção pedida na
 * loja da sessão; login, escolha, raiz, caminho desconhecido ou outra loja levam ao PDV da loja da sessão (a escolha de
 * verdade entre lojas é da F4-T06).
 */
export function destinoDaRota(rota: RotaLida, logado: boolean, loja: EmpresaELoja | null): string | null {
  if (!logado) return rota.tipo === 'login' ? null : CAMINHO_DO_LOGIN;
  if (!loja) return null;
  const naLoja = rota.tipo === 'loja' && rota.empresaId === loja.empresaId && rota.lojaId === loja.lojaId;
  if (naLoja && rota.secao !== null) return null;
  return caminhoDaSecao(loja, SECAO_INICIAL);
}
