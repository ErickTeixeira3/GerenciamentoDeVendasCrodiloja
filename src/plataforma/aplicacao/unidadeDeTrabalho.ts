// Porta Unidade de Trabalho (F3-T09; D-43, D-72; plano §4.4 e §4.6). O caso de uso declara intenções sobre
// documentos de coleções declaradas (criar, mesclar, atualizar parte, incrementar, exigir versão), sem conhecer o
// Firestore nem os caminhos. Dois modos:
// - lote: escritas sem leitura. `enviar()` aplica no cache local na hora, inclusive sem rede, e devolve à parte a
//   confirmação do servidor (venda offline, A6);
// - transação: leituras e escritas atômicas, que exigem conexão (edição e cancelamento de venda, M1 e M2). As escritas
//   ficam guardadas e só são aplicadas no fim, se o caso de uso devolver sucesso; uma falha não grava nada.
// Os adaptadores (Firestore e memória) ficam em `plataforma/infra/unidadeDeTrabalho`.
import { erroApp, falha, sucesso, type Result } from '../dominio/erros';

/** Documento de uma coleção declarada (`escopo/Nome`). Sem `id` só na declaração por documento. */
export interface Alvo {
  readonly colecao: string;
  readonly id?: string;
  /** Documento `{id}/Versoes/{versao}` da entidade versionada (D-75), em vez da própria entidade. */
  readonly versao?: number;
}

export type Dados = Readonly<Record<string, unknown>>;

type TipoEspecial = 'horaDoServidor' | 'incremento' | 'unirAoArray' | 'referencia';

/** Valor que o banco resolve na gravação. Os adaptadores traduzem (Firestore: `serverTimestamp`, `increment` e `arrayUnion`). */
export class ValorEspecial {
  private constructor(
    readonly tipo: TipoEspecial,
    readonly numero = 0,
    readonly itens: readonly unknown[] = [],
    readonly alvo: Alvo | null = null,
  ) {}

  static horaDoServidor(): ValorEspecial {
    return new ValorEspecial('horaDoServidor');
  }

  static incremento(numero: number): ValorEspecial {
    if (!Number.isFinite(numero)) throw new TypeError(`Incremento inválido: ${numero}`);
    return new ValorEspecial('incremento', numero);
  }

  static unirAoArray(itens: readonly unknown[]): ValorEspecial {
    return new ValorEspecial('unirAoArray', 0, itens);
  }

  /** Referência a outro documento (no v1, o produto aponta para a coleção assim). */
  static referencia(alvo: Alvo): ValorEspecial {
    return new ValorEspecial('referencia', 0, [], alvo);
  }
}

export const horaDoServidor = (): ValorEspecial => ValorEspecial.horaDoServidor();
export const incremento = (numero: number): ValorEspecial => ValorEspecial.incremento(numero);
export const unirAoArray = (...itens: readonly unknown[]): ValorEspecial => ValorEspecial.unirAoArray(itens);
export const referenciaA = (alvo: Alvo): ValorEspecial => ValorEspecial.referencia(alvo);

/**
 * Escritas de um lote ou transação.
 * - `criar`: grava o documento inteiro (as chaves são nomes de campo, sem pontos como caminho).
 * - `mesclar`: grava só os campos dados, mesclando mapas; cria o documento se faltar.
 * - `atualizarParcial`: atualiza campos de um documento que existe; a chave `a.b` é o campo `b` do mapa `a`.
 * - `incrementar`: `atualizarParcial` com um incremento em cada campo de `deltas`, mais os `extras`.
 */
export interface Escritas {
  criar(alvo: Alvo, dados: Dados): void;
  mesclar(alvo: Alvo, dados: Dados): void;
  atualizarParcial(alvo: Alvo, campos: Dados): void;
  incrementar(alvo: Alvo, deltas: Readonly<Record<string, number>>, extras?: Dados): void;
}

export type Operacao =
  | { readonly tipo: 'criar' | 'mesclar'; readonly alvo: Alvo; readonly dados: Dados }
  | { readonly tipo: 'atualizar'; readonly alvo: Alvo; readonly dados: Dados };

export interface EnvioDoLote {
  /** Resolve quando o servidor confirma o lote ou o recusa. Sem rede, fica pendente até a volta da conexão. */
  readonly noServidor: Promise<Result<void>>;
}

export interface Lote extends Escritas {
  readonly operacoes: number;
  /** Aplica no cache local agora. A falha aqui (lote grande demais, dado inválido) significa que nada foi gravado. */
  enviar(): Result<EnvioDoLote>;
}

export interface Transacao extends Escritas {
  ler(alvo: Alvo): Promise<Dados | null>;
  /** Lê o documento e confere a `versao` (ausente vale 0, como nos documentos v1). */
  exigirVersao(alvo: Alvo, versao: number): Promise<Result<Dados>>;
}

export interface UnidadeDeTrabalho {
  lote(): Lote;
  /** Executa a transação. As escritas só são aplicadas se `executar` devolver sucesso. */
  emTransacao<T>(executar: (t: Transacao) => Promise<Result<T>>): Promise<Result<T>>;
}

/** Operações por lote do Firestore. Quem grava mais que isso divide em lotes (ex.: `reporEstoque`, de 400 em 400). */
export const LIMITE_DO_LOTE = 500;

export const ehObjetoSimples = (valor: unknown): valor is Record<string, unknown> => {
  if (typeof valor !== 'object' || valor === null) return false;
  const prototipo: unknown = Object.getPrototypeOf(valor);
  return prototipo === Object.prototype || prototipo === null;
};

/** Acumulador de escritas, comum aos adaptadores. Depois de `fechar()`, qualquer escrita é erro de programação. */
export function acumularEscritas(): { readonly escritas: Escritas; readonly operacoes: Operacao[]; fechar(): void } {
  const operacoes: Operacao[] = [];
  let fechado = false;
  const guardar = (op: Operacao) => {
    if (fechado) throw new Error('Escrita depois do envio do lote ou do fim da transação.');
    operacoes.push(op);
  };
  const escritas: Escritas = {
    criar: (alvo, dados) => guardar({ tipo: 'criar', alvo, dados }),
    mesclar: (alvo, dados) => guardar({ tipo: 'mesclar', alvo, dados }),
    atualizarParcial: (alvo, dados) => guardar({ tipo: 'atualizar', alvo, dados }),
    incrementar: (alvo, deltas, extras = {}) => {
      const incrementos = Object.fromEntries(Object.entries(deltas).map(([campo, n]) => [campo, incremento(n)]));
      guardar({ tipo: 'atualizar', alvo, dados: { ...extras, ...incrementos } });
    },
  };
  return {
    escritas,
    operacoes,
    fechar: () => {
      fechado = true;
    },
  };
}

/** Falha de lote acima do limite, conferida antes de gravar qualquer coisa. */
export function conferirTamanhoDoLote(operacoes: number): Result<void> {
  return operacoes > LIMITE_DO_LOTE
    ? falha(erroApp('lote.grandeDemais', { detalhes: { operacoes, limite: LIMITE_DO_LOTE } }))
    : sucesso(undefined);
}

/** Conferência da versão esperada (concorrência otimista, D-20). */
export function conferirVersao(dados: Dados | null, alvo: Alvo, versao: number): Result<Dados> {
  if (!dados) return falha(erroApp('documento.inexistente', { detalhes: { ...alvo } }));
  const atual = typeof dados['versao'] === 'number' ? dados['versao'] : 0;
  if (atual !== versao) {
    return falha(
      erroApp('concorrencia.conflito', { detalhes: { ...alvo, versaoEsperada: versao, versaoAtual: atual } }),
    );
  }
  return sucesso(dados);
}
