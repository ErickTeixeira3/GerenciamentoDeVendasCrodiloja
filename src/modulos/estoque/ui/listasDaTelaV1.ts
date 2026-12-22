// O formato de hoje da lista de depósitos (F13-T01; D-84, D-97; provisório até a F13-T03): o adaptador que estava na
// infra (`depositoParaTela`) monta, das entidades da sessão, o que as telas ainda recebem: só os ativos, o padrão
// primeiro e depois por nome.
import { listaDaTelaV1 } from '@plataforma/ui/dados/listaDaTelaV1';
import type { ListaDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import type { Deposito } from '../dominio/deposito';

const compararDepositos = (a: Deposito, b: Deposito): number => {
  if (a.padrao && !b.padrao) return -1;
  if (!a.padrao && b.padrao) return 1;
  return a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' });
};

export const depositosParaTelaV1 = (depositos: readonly Deposito[]): ListaDeTelaV1 =>
  listaDaTelaV1(
    [...depositos]
      .sort(compararDepositos)
      .map((d) => ({ id: d.id, nome: d.nome, descricao: d.descricao, padrao: d.padrao, excluido: d.excluido })),
  );
