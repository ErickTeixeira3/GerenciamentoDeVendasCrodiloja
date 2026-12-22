// Porta do perfil global do usuário (`Usuarios/{uid}`, F8-T13; D-49). Desde a F12-T06 (AF-12), um repositório só grava
// o documento: os aceites dos termos e a última loja em que a conta entrou (`ultimoContexto`, plano §4.6, passo 3).
import type { Result } from '../dominio/erros';
import type { AceiteDeTermo } from '../dominio/termos';

/** A empresa e a loja em que a conta entrou por último. */
export interface UltimoContexto {
  readonly empresaId: string;
  readonly lojaId: string;
}

export interface PerfilDoUsuario {
  readonly uid: string;
  readonly nome: string;
  readonly aceites: readonly AceiteDeTermo[];
  readonly ultimoContexto: UltimoContexto | null;
  readonly versao: number;
}

export interface RepositorioDeUsuario {
  lerPerfil(uid: string): Promise<Result<PerfilDoUsuario | null>>;
  salvarAceites(uid: string, aceites: readonly AceiteDeTermo[]): Promise<Result<void>>;
  /** Lembra a última loja. Exige conexão; quem chama não espera nem bloqueia a entrada por isso. */
  salvarUltimoContexto(uid: string, contexto: UltimoContexto): Promise<Result<void>>;
}
