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

/**
 * As abas internas que viram sub-rotas (F4-T02.c): o trecho da URL e o valor que a tela antiga usa. A 1ª é a padrão.
 * Desde a F5-T05.a, as abas declaradas pelos módulos (`ABAS_DECLARADAS`) também, com o valor igual ao trecho.
 */
const SUBSECOES: Readonly<Partial<Record<Secao, Readonly<Record<string, string>>>>> = Object.fromEntries(
  SECOES_DECLARADAS.flatMap((s) => {
    const abas = Object.fromEntries((ABAS_DECLARADAS.get(s.id) ?? []).map((a) => [a.sub, a.sub]));
    const todas = { ...s.subsecoes, ...abas };
    return Object.keys(todas).length > 0 ? [[s.id, todas]] : [];
  }),
);

const ehSub = (secao: Secao, sub: string): boolean => Object.hasOwn(SUBSECOES[secao] ?? {}, sub);

export const caminhoDaSecao = (onde: EmpresaELoja, secao: Secao, sub?: string): string =>
  `/e/${encodeURIComponent(onde.empresaId)}/l/${encodeURIComponent(onde.lojaId)}/${secao}` +
  (sub !== undefined && ehSub(secao, sub) ? `/${sub}` : '');

/** O valor da aba interna da tela antiga para a sub-rota (sem sub-rota válida: a 1ª aba da seção). */
export const abaInternaDaSub = (secao: Secao, sub: string | null | undefined): string | undefined => {
  const subs = SUBSECOES[secao];
  if (!subs) return undefined;
  return sub && ehSub(secao, sub) ? subs[sub] : Object.values(subs)[0];
};

/** A sub-rota da aba interna da tela antiga. */
export const subDaAbaInterna = (secao: Secao, aba: string): string | undefined =>
  Object.entries(SUBSECOES[secao] ?? {}).find(([, valor]) => valor === aba)?.[0];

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

/** As abas das telas antigas e as seções da URL (a aba `regras` é a seção `precos`). */
const ABA_DA_SECAO: ReadonlyMap<Secao, string> = new Map(SECOES_DECLARADAS.map((s) => [s.id, s.aba]));

export const abaDaSecao = (secao: Secao): string => ABA_DA_SECAO.get(secao) ?? secao;

export const secaoDaAba = (aba: string): Secao => SECOES.find((s) => ABA_DA_SECAO.get(s) === aba) ?? SECAO_INICIAL;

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
