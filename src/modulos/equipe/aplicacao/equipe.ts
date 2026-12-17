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

export interface RepositorioDeEquipe {
  listarMembros(): Promise<Result<readonly MembroDaEquipe[]>>;
  listarLojas(): Promise<Result<readonly LojaDaEquipe[]>>;
  salvarMembro(entrada: EntradaDeMembro, anterior?: MembroDaEquipe | null): Promise<Result<void>>;
  listarConvites(): Promise<Result<readonly ConviteDaEquipe[]>>;
  criarConvite(entrada: EntradaDeConvite): Promise<Result<ConviteDaEquipe>>;
  cancelarConvite(convite: ConviteDaEquipe): Promise<Result<void>>;
}

export interface AceiteDeConvitePublico {
  lerConvite(empresaId: string, conviteId: string): Promise<Result<ConviteDaEquipe | null>>;
  aceitarConvite(empresaId: string, convite: ConviteDaEquipe, conta: ContaLogada, nome: string): Promise<Result<void>>;
}
