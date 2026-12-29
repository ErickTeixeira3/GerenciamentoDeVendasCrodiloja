// Depósito como o código novo o vê (F3-T02, F13-T01). O `padrao` vem de `Lojas/{l}/Configuracoes/estoque` (F6): é o
// depósito que a configuração da loja aponta. A ordem e o padrão das telas também ficam aqui (F13-T03).
import { compararPorNome } from '@plataforma/dominio/ordenacao';

export interface Deposito {
  readonly id: string;
  readonly nome: string;
  readonly descricao: string;
  readonly padrao: boolean;
  readonly excluido: boolean;
  /**
   * O mínimo de cada variante neste depósito, na menor unidade (E-27, preparado na F14-T06): o ponto de encaixe do
   * aviso de reposição, uma fonte de alerta como a da validade. Ausente = nenhuma variante tem mínimo.
   */
  readonly estoqueMinimo?: Readonly<Record<string, number>>;
}

/** Saldo por depósito e por variante, só dos depósitos da loja da sessão (`Estoques/{depositoId}.porVariante`). */
export type SaldosPorDeposito = Readonly<Record<string, Readonly<Record<string, number>>>>;

/** Os depósitos ativos da loja, o padrão primeiro e depois por nome (pt-BR, sem diferenciar maiúsculas e acentos). */
export const depositosEmOrdem = (depositos: readonly Deposito[]): Deposito[] =>
  depositos
    .filter((d) => !d.excluido)
    .sort((a, b) => (a.padrao === b.padrao ? compararPorNome(a, b) : a.padrao ? -1 : 1));

/** O depósito padrão da loja, senão o primeiro da lista, senão nenhum. */
export const depositoPadrao = <D extends { readonly padrao: boolean }>(depositos: readonly D[]): D | null =>
  depositos.find((d) => d.padrao) ?? depositos[0] ?? null;
