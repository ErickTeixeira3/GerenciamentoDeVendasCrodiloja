// Origem de venda (ex-evento, D-34) como o código novo a vê (F3-T02). `depositoId` nulo = depósito padrão.
import { naoExcluidosPorNome } from '@plataforma/dominio/ordenacao';

export interface Origem {
  readonly id: string;
  readonly nome: string;
  readonly depositoId: string | null;
  readonly excluido: boolean;
}

/** As origens não excluídas, em A-Z (pt-BR), como o topo, o modal e as telas as listam (F13-T04). */
export const origensEmOrdem = (origens: readonly Origem[]): Origem[] => naoExcluidosPorNome(origens);
