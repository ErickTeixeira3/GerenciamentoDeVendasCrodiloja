// A sessão aberta pelo `EmpresaLojaGate` (F4-T06.a), para a fachada das telas antigas (`firestoreService.js`), que
// não recebe parâmetros. O gate a define ao abrir a sessão e a apaga ao descartá-la. Sai com a fachada (F5-T08).
import type { ComposicaoDaSessao } from './composicao';

let ativa: ComposicaoDaSessao | null = null;

export function definirSessaoAtiva(sessao: ComposicaoDaSessao | null): void {
  ativa = sessao;
}

/** A sessão aberta. As telas só aparecem depois de o gate abri-la: sem ela, é erro de programação. */
export function sessaoAtiva(): ComposicaoDaSessao {
  if (!ativa) throw new Error('Nenhuma sessão aberta pelo EmpresaLojaGate');
  return ativa;
}
