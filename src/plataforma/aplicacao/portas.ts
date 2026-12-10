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
  readonly recurso: string;
  readonly quantidade: number;
  readonly em: Date;
}

export interface ContadorDeUso {
  contar(escritas: Escritas, uso: UsoContado): void;
}

/** Até a F6 não há a coleção `Uso`: a contagem não grava nada. */
export const SEM_CONTAGEM_DE_USO: ContadorDeUso = { contar: () => undefined };
