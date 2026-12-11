// As ações sobre as origens que a interface do módulo usa (F5-T07; plano §4.3): uma porta, que o repositório de
// origens da sessão (`infra/repositorios.ts`) cumpre. A tela não conhece o repositório nem o Firestore, e o teste dela
// passa uma versão em memória.
import type { Result } from '@plataforma/dominio/erros';

export interface AcoesDasOrigens {
  /** Cria a origem; sem depósito (`null`), vale o padrão no momento da venda (ORIG-01, ORIG-03). */
  criar(nome: string, depositoId: string | null): Promise<Result<{ readonly id: string }>>;
  /** Renomeia, sem mexer no depósito (ORIG-04). */
  atualizar(id: string, nome: string): Promise<Result<void>>;
  definirDeposito(id: string, depositoId: string | null): Promise<Result<void>>;
  /** Exclusão lógica (ORIG-05). */
  excluir(id: string): Promise<Result<void>>;
}
