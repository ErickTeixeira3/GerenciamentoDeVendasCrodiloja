// Portas do painel da plataforma (F8-T08, F8-T09, F8-T12).
import type { CriadorDeEmpresa, EmpresaResumo } from '@modulos/empresa/publico/aplicacao';
import type { ErroDoAppLido } from '@plataforma/aplicacao/registradorDeErros';
import type { Result } from '@plataforma/dominio/erros';

import type { SituacaoValida } from '../dominio/acessoPlataforma';
import type { EntradaDePlano, PlanoCadastrado } from './planos';

export interface RepositorioDoAdmin {
  listarEmpresas(): Promise<Result<readonly EmpresaResumo[]>>;
  listarPlanos(): Promise<Result<readonly PlanoCadastrado[]>>;
  salvarPlano(entrada: EntradaDePlano): Promise<Result<PlanoCadastrado>>;
  alterarSituacaoEmpresa(empresaId: string, situacao: SituacaoValida): Promise<Result<void>>;
  alterarPlanoEmpresa(empresaId: string, plano: PlanoCadastrado): Promise<Result<void>>;
  /** Grava `AcessoDaPlataforma` na auditoria da empresa de cliente antes de acessá-la (D-71). */
  registrarAcessoDaPlataforma(empresaId: string, motivo: string): Promise<Result<void>>;
  listarErrosApp(limite?: number): Promise<Result<readonly ErroDoAppLido[]>>;
  readonly criadorDeEmpresa: CriadorDeEmpresa;
}
