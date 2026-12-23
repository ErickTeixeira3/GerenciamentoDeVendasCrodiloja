// O depósito escolhido na tela de estoque (F4-T01.b, F13-T03; EST-01, EST-07; corrige o M15 do depósito): guardado em
// `estoque:{uid}:{e}:{l}:depositoSelecionado` e validado contra os depósitos ativos. Vazio (nada guardado) é "todos os
// depósitos", e um depósito que não existe mais volta a "todos" (antes, os ajustes iam para uma chave fantasma).
// Até a v2.0.2, "todos" ficava guardado como `'all'`, um valor sentinela (AGENTS §2.15): ao abrir a sessão, esse valor
// guardado é apagado, e a tela volta a "todos" como antes (D-97, D).
import type { ArmazenamentoDaSessao } from '@plataforma/aplicacao/armazenamentoLocal';
import { criarSelecaoValidada, type StoreDeSelecao } from '@plataforma/ui/dados/selecao';
import { criarVistaDeColecoes, type StoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import { depositosEmOrdem, type Deposito } from '../dominio/deposito';

export const DEPOSITO_SELECIONADO = { area: 'estoque', nome: 'depositoSelecionado' } as const;

/** O valor de "todos" que as versões até a v2.0.2 guardavam no aparelho. */
const TODOS_ATE_A_V2_0_2 = 'all';

const ehTexto = (valor: unknown): valor is string => typeof valor === 'string';

export function criarDepositoSelecionado(
  armazenamento: ArmazenamentoDaSessao,
  depositos: StoreDeColecao<readonly Deposito[]>,
): StoreDeSelecao {
  const { area, nome } = DEPOSITO_SELECIONADO;
  if (armazenamento.lerJson(area, nome, ehTexto) === TODOS_ATE_A_V2_0_2) armazenamento.remover(area, nome);
  const ativos = criarVistaDeColecoes({ depositos }, [] as readonly Deposito[], (v) => depositosEmOrdem(v.depositos));
  return criarSelecaoValidada(armazenamento, ativos, { ...DEPOSITO_SELECIONADO, substituto: () => '' });
}
