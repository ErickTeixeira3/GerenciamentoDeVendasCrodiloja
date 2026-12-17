// Rotas do app (F4-T02; plano §4.6 e §4.7): a empresa e a loja ficam na URL, sob `/e/{empresaId}/l/{lojaId}/`, com uma
// seção por tela (`pdv`, `vendas`, `produtos` e `precos`); fora da loja, `/login` e `/escolher`. Aqui só o texto dos
// caminhos: o router (`router.tsx`) e o shell usam estas funções. Desde a F4-T08.b as seções, as abas e as sub-rotas
// vêm das partes de interface dos módulos (`modulos.ui.ts`), não de listas fixas daqui.
import type { EmpresaELoja } from './composicao';
import { ABAS_DECLARADAS, SECOES_DECLARADAS } from './modulos.ui';

export const SECOES: readonly string[] = SECOES_DECLARADAS.map((s) => s.id);
/** O id de uma seção declarada por um módulo. */
export type Secao = string;
/** A 1ª seção do menu (a de menor `ordem`). */
export const SECAO_INICIAL: Secao = SECOES[0] ?? 'pdv';

export const CAMINHO_DO_LOGIN = '/login';
export const CAMINHO_DA_ESCOLHA = '/escolher';

export type RotaLida =
  | { readonly tipo: 'login' }
  | { readonly tipo: 'escolher' }
  | { readonly tipo: 'convite'; readonly empresaId: string; readonly conviteId: string }
  | {
      readonly tipo: 'loja';
      readonly empresaId: string;
      readonly lojaId: string;
      readonly secao: Secao | null;
      /** A aba interna da seção, se a URL traz uma válida para ela (F4-T02.c). */
      readonly sub: string | null;
    }
  | { readonly tipo: 'outra' };

const ehSecao = (texto: string): boolean => SECOES.includes(texto);

/** As sub-rotas de cada seção (F4-T02.c): desde a F5-T05.a, as abas declaradas pelos módulos (`ABAS_DECLARADAS`). */
const ehSub = (secao: Secao, sub: string): boolean => (ABAS_DECLARADAS.get(secao) ?? []).some((a) => a.sub === sub);

export const caminhoDaSecao = (onde: EmpresaELoja, secao: Secao, sub?: string): string =>
  `/e/${encodeURIComponent(onde.empresaId)}/l/${encodeURIComponent(onde.lojaId)}/${secao}` +
  (sub !== undefined && ehSub(secao, sub) ? `/${sub}` : '');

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
  if (partes.length === 3 && partes[0] === 'convite' && partes[1] && partes[2]) {
    return { tipo: 'convite', empresaId: partes[1], conviteId: partes[2] };
  }
  const [e, empresaId, l, lojaId, secao, sub] = partes;
  if (e === 'e' && l === 'l' && empresaId && lojaId) {
    const valida = secao !== undefined && ehSecao(secao) ? secao : null;
    return {
      tipo: 'loja',
      empresaId,
      lojaId,
      secao: valida,
      sub: valida && sub !== undefined && ehSub(valida, sub) ? sub : null,
    };
  }
  return { tipo: 'outra' };
}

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
