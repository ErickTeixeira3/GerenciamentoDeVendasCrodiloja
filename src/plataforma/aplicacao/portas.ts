// Portas comuns da plataforma (F3-T09; D-72; plano §4.2). Os casos de uso recebem estas portas, e
// `app/composicao.ts` liga os adaptadores: os do navegador no app e os de memória nos testes.
import type { Escritas } from './unidadeDeTrabalho';

/** A conta, a empresa e a loja da sessão. Tudo o que é da sessão é criado com ele e descartado na troca. */
export interface ContextoDaSessao {
  readonly uid: string;
  readonly empresaId: string;
  readonly lojaId: string;
}

export interface Relogio {
  agora(): Date;
}

/** Ids gerados no aparelho, antes de gravar: a venda tem id desde o primeiro item (A6, plano §4.6). */
export interface GeradorDeId {
  novoId(): string;
}

/** Uso do plano (D-59): soma o uso no mesmo lote da operação, só por incremento. */
export interface UsoContado {
  /** Um dos limites do plano (`LIMITES`): `produtos`, `depositos`… ou `vendasMes`. */
  readonly recurso: string;
  /** Quanto somar (negativo ao excluir). */
  readonly quantidade: number;
  /** Outros campos de `Uso/atual` alterados pela mesma operação (ex.: produto + foto no mesmo lote). */
  readonly extras?: Readonly<Record<string, number>>;
  readonly em: Date;
  /** A auditoria da operação (`ultimaOperacao` do contador, D-74). */
  readonly operacao: string;
}

export interface ContadorDeUso {
  contar(escritas: Escritas, uso: UsoContado): void;
}

/** Até a virada (F6-T02) o app não grava em `Uso`: a contagem não grava nada. A v2 está em `infra/contadorDeUso.ts`. */
export const SEM_CONTAGEM_DE_USO: ContadorDeUso = { contar: () => undefined };
