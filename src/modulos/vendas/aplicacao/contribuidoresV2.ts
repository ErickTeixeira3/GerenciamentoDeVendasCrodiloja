// Contribuidores do lote de venda v2 (F6-T10.b; D-63, D-68, D-73; plano §4.6 e §4.8): como os do v1
// (`contribuidores.ts`), mas recebem a venda v2 antes e depois da operação, em centavos, e incrementam contadores v2
// (por `mesclar`, que cria o documento se faltar). O resumo do dia (relatorios) entra por aqui; o caixa (E-05) e o
// histórico do cliente (E-01) também entrarão. O contribuidor não lê nada: só cria e incrementa.
// Os casos de uso v2 (T02.e) chamam `aplicarContribuidoresV2` no lote do registro e na transação da edição e do
// cancelamento; até a troca (T02.f), nada está ligado no app.
import type { Escritas } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { criarRegistro, type Registro } from '@plataforma/registros/registro';
import type { VendaV2 } from '../dominio/vendaV2';

/** A venda antes (`null` no registro) e depois da operação, com a auditoria dela (a `ultimaOperacao`). */
export interface MudancaDaVendaV2 {
  readonly vendaId: string;
  readonly anterior: VendaV2 | null;
  readonly nova: VendaV2;
  /** Id da auditoria da operação: `Venda-{id}-{versao}`. */
  readonly operacao: string;
}

/** `criar` para registros e `mesclar` para os contadores v2 (`ContadoresV2.incrementar`). */
export type EscritasDoContribuidorV2 = Pick<Escritas, 'criar' | 'mesclar'>;

export interface ContribuidorDoLoteDeVendaV2 {
  contribuir(mudanca: MudancaDaVendaV2, escritas: EscritasDoContribuidorV2): void;
}

export const criarRegistroDeContribuidoresDoLoteV2 = (): Registro<ContribuidorDoLoteDeVendaV2> =>
  criarRegistro<ContribuidorDoLoteDeVendaV2>('vendas.contribuidoresDoLoteV2');

/** Cada contribuidor, na ordem de registro, recebe só `criar` e `mesclar` do lote ou da transação. */
export function aplicarContribuidoresV2(
  contribuidores: Registro<ContribuidorDoLoteDeVendaV2>,
  mudanca: MudancaDaVendaV2,
  lote: Escritas,
): void {
  const escritas: EscritasDoContribuidorV2 = {
    criar: (alvo, dados) => lote.criar(alvo, dados),
    mesclar: (alvo, dados) => lote.mesclar(alvo, dados),
  };
  for (const [, contribuidor] of contribuidores.entradas()) contribuidor.contribuir(mudanca, escritas);
}
