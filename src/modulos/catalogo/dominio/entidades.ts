// Entidades do catálogo como o código novo as vê (F3-T02): ids em texto e dinheiro em centavos. O formato gravado
// (v1 até a F6) só aparece nos mappers da infra.
import type { Centavos } from '@plataforma/dominio/dinheiro';

export interface ClassificacaoDoCatalogo {
  readonly id: string;
  readonly nome: string;
  readonly excluido: boolean;
}

export type Categoria = ClassificacaoDoCatalogo;
export type Colecao = ClassificacaoDoCatalogo;

export interface Produto {
  readonly id: string;
  readonly nome: string;
  readonly precoCentavos: Centavos;
  readonly categoriaId: string | null;
  readonly colecaoId: string | null;
  readonly ativo: boolean;
  readonly excluido: boolean;
  readonly fotoUrl: string | null;
}
