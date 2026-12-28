// Regras de visibilidade de seções e abas por permissão (F8-T03; D-47) e pelo recurso do plano (F14-T02.c; D-59).
import { podeNaSessao, temRecursoNaSessao, type EstadoDaSessao } from '@plataforma/ui/sessao/store';
import type { AbaDef, SecaoDef } from '@plataforma/registros/modulo';

/** O recurso do plano ligado, quando a seção ou a aba pede um; vale também para o admin (D-59). */
const recursoLigado = (item: { readonly requerRecurso?: string }, estado: EstadoDaSessao): boolean =>
  item.requerRecurso === undefined || temRecursoNaSessao(item.requerRecurso)(estado);

/** As seções só do admin são da plataforma, não do plano da empresa: valem para ele com qualquer recurso. */
export function podeVerSecao(
  secao: Pick<SecaoDef, 'acoesQualquer' | 'soAdmin' | 'requerRecurso'>,
  estado: EstadoDaSessao,
): boolean {
  if (secao.soAdmin) return estado.ator.admin;
  if (!recursoLigado(secao, estado)) return false;
  if (!secao.acoesQualquer || secao.acoesQualquer.length === 0) return true;
  return secao.acoesQualquer.some((acao) => podeNaSessao(acao)(estado));
}

export function podeVerAba(aba: Pick<AbaDef, 'acoesQualquer' | 'requerRecurso'>, estado: EstadoDaSessao): boolean {
  if (!recursoLigado(aba, estado)) return false;
  if (!aba.acoesQualquer || aba.acoesQualquer.length === 0) return true;
  return aba.acoesQualquer.some((acao) => podeNaSessao(acao)(estado));
}
