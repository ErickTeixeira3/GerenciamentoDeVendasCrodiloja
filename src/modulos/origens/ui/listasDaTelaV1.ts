// O formato de hoje da lista de origens (F13-T01; D-84, D-97; provisório até a F13-T04): o adaptador que estava na
// infra (`origemParaTela`) monta, das entidades da sessão, o que as telas ainda recebem: só as ativas, por nome.
import { compararNomesDaTelaV1, listaDaTelaV1 } from '@plataforma/ui/dados/listaDaTelaV1';
import type { ListaDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import type { Origem } from '../dominio/origem';

export const origensParaTelaV1 = (origens: readonly Origem[]): ListaDeTelaV1 =>
  listaDaTelaV1(
    origens
      .map((o) => ({ id: o.id, nome: o.nome, depositoId: o.depositoId, excluido: o.excluido }))
      .sort(compararNomesDaTelaV1),
  );
