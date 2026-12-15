// Tipos e constantes da reversão da virada (F6-T08; plano §6.1). O plano fica em `reversao.ts`; as vendas v1, em
// `reversaoVendas.ts`.
import type { CamposRest, Documento, Instante } from './valores';

/** Ação gravada no histórico v1 dos documentos que a reversão muda. */
export const ACAO_DA_REVERSAO = 'REVERSAO_V2';
/** Autor (`por`) das entradas e dos metadados v1 gravados pela reversão, que não tem conta. */
export const AUTOR_DA_REVERSAO = 'sistema';
/** Chave do total sem depósito (venda antiga sem depósito, D-36) no relatório. */
export const SEM_DEPOSITO = '(sem depósito)';

/** Documento lido de um ambiente: decodificado, no formato REST e com o `updateTime`. */
export interface DocLido {
  readonly dados: Documento;
  readonly fields: CamposRest;
  readonly updateTime: string;
}

export interface DocV2Lido {
  readonly id: string;
  readonly dados: Documento;
}

export interface EntradaDaReversao {
  readonly lojaId: string;
  /** Caminhos das coleções da raiz (pelo `criarCaminhos` no layout `raiz`). */
  readonly colecoesDaRaiz: { readonly vendas: string; readonly produtos: string };
  readonly raizVendas: ReadonlyMap<string, DocLido>;
  readonly raizProdutos: ReadonlyMap<string, DocLido>;
  readonly raizDepositos: readonly DocV2Lido[];
  readonly vendasV2: readonly DocV2Lido[];
  /** `VendasCustos` (só as vendas legadas têm). */
  readonly custosDasVendas: ReadonlyMap<string, Documento>;
  /** `ProdutosCustos`: o custo de cada variante hoje (`porVariante`). */
  readonly custosDosProdutos: ReadonlyMap<string, Documento>;
  readonly movimentosV2: readonly DocV2Lido[];
  /** E-mail de uma conta (o formato v1 grava o e-mail em `criadoPor`); nunca é impresso. */
  readonly emailDe: (uid: string) => string | null;
  readonly agora: Instante;
  /** Id da execução, gravado no histórico. */
  readonly execucao: string;
}

export interface EscritaDaReversao {
  readonly caminho: string;
  readonly tipo: 'venda' | 'produto';
  readonly acao: 'criar' | 'sobrescrever';
  readonly fields: CamposRest;
  readonly updateTime?: string;
}

export interface UnidadesRevertidas {
  readonly produtoId: string;
  readonly depositoId: string | null;
  readonly delta: number;
}

export interface PlanoDaReversao {
  readonly escritas: readonly EscritaDaReversao[];
  readonly vendasNovas: readonly string[];
  readonly vendasAlteradas: readonly string[];
  /** Vendas legadas com versão maior que 1, mas iguais às da raiz (nada a gravar). */
  readonly vendasIguais: readonly string[];
  readonly movimentos: number;
  readonly unidades: readonly UnidadesRevertidas[];
  readonly avisos: readonly string[];
}
