// Porta do perfil global do usuário (`Usuarios/{uid}`, F8-T13; D-49).
import type { Result } from '../dominio/erros';
import type { AceiteDeTermo } from '../dominio/termos';

export interface PerfilDoUsuario {
  readonly uid: string;
  readonly nome: string;
  readonly aceites: readonly AceiteDeTermo[];
  readonly versao: number;
}

export interface RepositorioDeUsuario {
  lerPerfil(uid: string): Promise<Result<PerfilDoUsuario | null>>;
  salvarAceites(uid: string, aceites: readonly AceiteDeTermo[]): Promise<Result<void>>;
}
