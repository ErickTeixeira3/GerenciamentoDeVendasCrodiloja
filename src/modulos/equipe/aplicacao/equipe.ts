// Portas do módulo de equipe e convites (F8-T01, F8-T11).
import type { ContaLogada } from '@plataforma/aplicacao/autenticacao';
import type { Result } from '@plataforma/dominio/erros';

import type { ConviteDaEquipe, EntradaDeConvite } from './convites';
import type { EntradaDeMembro, MembroDaEquipe } from './membros';

export interface LojaDaEquipe {
  readonly id: string;
  readonly nome: string;
  readonly situacao: string;
}

/**
 * A conferência do caso de uso sobre os membros lidos na transação da gravação (F12-T03): a recusa desfaz a gravação,
 * e o erro dela volta como está.
 */
export type ConferenciaDaEquipe = (membros: readonly MembroDaEquipe[]) => Result<void>;

/**
 * Os membros e convites que uma consulta lê (D-94): `soDaLoja` dá só os da loja (o gerente de uma loja não lê o resto
 * da equipe); sem ele, a equipe toda (o titular e o gerente da empresa).
 */
export interface RepositorioDeEquipe {
  listarMembros(soDaLoja?: string): Promise<Result<readonly MembroDaEquipe[]>>;
  listarLojas(): Promise<Result<readonly LojaDaEquipe[]>>;
  /** Grava o membro, a auditoria e o uso numa transação, só se a conferência aceitar os membros do servidor. */
  salvarMembro(entrada: EntradaDeMembro, conferir: ConferenciaDaEquipe, soDaLoja?: string): Promise<Result<void>>;
  listarConvites(soDaLoja?: string): Promise<Result<readonly ConviteDaEquipe[]>>;
  criarConvite(entrada: EntradaDeConvite): Promise<Result<ConviteDaEquipe>>;
  cancelarConvite(convite: ConviteDaEquipe): Promise<Result<void>>;
}

export interface AceiteDeConvitePublico {
  lerConvite(empresaId: string, conviteId: string): Promise<Result<ConviteDaEquipe | null>>;
  aceitarConvite(empresaId: string, convite: ConviteDaEquipe, conta: ContaLogada, nome: string): Promise<Result<void>>;
}
