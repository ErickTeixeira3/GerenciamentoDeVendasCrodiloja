// Regras de visibilidade de seções e abas por permissão (F8-T03; D-47).
import { podeNaSessao, type EstadoDaSessao } from '@plataforma/ui/sessao/store';
import type { AbaDef, SecaoDef } from '@plataforma/registros/modulo';

export function podeVerSecao(secao: Pick<SecaoDef, 'acoesQualquer' | 'soAdmin'>, estado: EstadoDaSessao): boolean {
  if (secao.soAdmin) return estado.ator.admin;
  if (!secao.acoesQualquer || secao.acoesQualquer.length === 0) return true;
  return secao.acoesQualquer.some((acao) => podeNaSessao(acao)(estado));
}

export function podeVerAba(aba: Pick<AbaDef, 'acoesQualquer'>, estado: EstadoDaSessao): boolean {
  if (!aba.acoesQualquer || aba.acoesQualquer.length === 0) return true;
  return aba.acoesQualquer.some((acao) => podeNaSessao(acao)(estado));
}
