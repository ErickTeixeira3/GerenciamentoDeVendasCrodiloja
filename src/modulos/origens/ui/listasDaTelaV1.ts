// O formato de hoje da lista de origens (F13-T01; D-84, D-97; provisório): o adaptador que estava na infra
// (`origemParaTela`) monta, das entidades da sessão, o que o PDV (até a F13-T05) e o histórico (até a F13-T06) ainda
// recebem: só as ativas, por nome. Desde a F13-T04, o topo, o modal, a origem atual e as telas de preços leem as
// entidades (`origensEmOrdem`).
import { compararNomesDaTelaV1, listaDaTelaV1 } from '@plataforma/ui/dados/listaDaTelaV1';
import type { ListaDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import type { Origem } from '../dominio/origem';

export const origensParaTelaV1 = (origens: readonly Origem[]): ListaDeTelaV1 =>
  listaDaTelaV1(
    origens
      .map((o) => ({ id: o.id, nome: o.nome, depositoId: o.depositoId, excluido: o.excluido }))
      .sort(compararNomesDaTelaV1),
  );
