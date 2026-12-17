// Portas de diagnóstico de erros do app (F8-T08; D-78).
import type { Result } from '../dominio/erros';
import type { ValorDeContexto } from '../dominio/errosApp';

export interface ContextoDoErro {
  readonly rota?: string;
  readonly empresaId?: string | null;
  readonly lojaId?: string | null;
  readonly contexto?: Readonly<Record<string, unknown>>;
}

export interface ErroDoAppLido {
  readonly id: string;
  readonly uid: string;
  readonly em: Date | null;
  readonly empresaId: string | null;
  readonly lojaId: string | null;
  readonly appVersao: string;
  readonly rota: string;
  readonly mensagem: string;
  readonly pilha: string;
  readonly contexto: Readonly<Record<string, ValorDeContexto>>;
}

export interface RegistradorDeErros {
  /** Registra silenciosamente (sem lançar exceção); deduplica por id determinístico no aparelho. */
  registrar(erro: unknown, opcoes?: ContextoDoErro): Promise<void>;
}

export interface LeitorDeErrosApp {
  listar(limite?: number): Promise<Result<readonly ErroDoAppLido[]>>;
}
