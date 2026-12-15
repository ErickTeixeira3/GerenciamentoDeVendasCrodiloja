// Portas das expansões (F6-T09; D-63, D-65; plano §2.6 e §4.8; AGENTS.md, regra 14). Só os contratos: nenhuma
// implementação existe no app. Quando a função for construída, o adaptador entra na infra e o `app/` o liga, sem
// editar quem usa a porta. As que dependem de servidor (fiscal, pagamento integrado, cobrança) exigem o Blaze.
// O teste de encaixe de cada uma está em `tests/extensao/expansoes.test.ts`.
import type { Result } from '../dominio/erros';

/** Texto aberto: os valores de hoje, mais os que uma expansão registrar. */
type Aberto<T extends string> = T | (string & {});

// E-02 · Nota fiscal (NFC-e e NF-e) ------------------------------------------------------------------------------

export interface PedidoDeDocumentoFiscal {
  readonly empresaId: string;
  readonly lojaId: string;
  readonly vendaId: string;
  readonly totalCentavos: number;
  /** CPF ou CNPJ do cliente, quando a venda tiver um (E-01); `null` no consumidor final. */
  readonly documentoDoCliente: string | null;
}

export interface DocumentoFiscalEmitido {
  readonly modelo: Aberto<'NFCe' | 'NFe'>;
  readonly chave: string;
  readonly numero: string;
  readonly emitidoEm: Date;
}

/** Emite o documento de uma venda; o resultado vai para `documentoFiscal`, reservado na venda (D-52). */
export interface EmissorFiscal {
  emitir(pedido: PedidoDeDocumentoFiscal): Promise<Result<DocumentoFiscalEmitido>>;
}

// E-04 · Pix com QR code e maquininha integrada -------------------------------------------------------------------

export interface PedidoDePagamento {
  readonly vendaId: string;
  /** Uma forma do registro `pagamentos.formas`. */
  readonly forma: string;
  readonly valorCentavos: number;
  readonly parcelas: number;
}

export interface TransacaoDePagamento {
  readonly id: string;
  readonly situacao: Aberto<'pendente' | 'aprovada' | 'recusada'>;
  /** O "copia e cola" do Pix, quando houver. */
  readonly qrCode: string | null;
}

/** A transação vai para `pagamentos[].transacao`, reservado na venda (`null` até aqui). */
export interface ProvedorPagamento {
  iniciar(pedido: PedidoDePagamento): Promise<Result<TransacaoDePagamento>>;
  consultar(transacaoId: string): Promise<Result<TransacaoDePagamento>>;
}

// E-16 · Cobrança da assinatura -----------------------------------------------------------------------------------

export interface SituacaoDaCobranca {
  /** A situação da empresa que a cobrança propõe (D-59): `ativa`, `suspensa`… */
  readonly situacao: Aberto<'ativa' | 'em_teste' | 'suspensa'>;
  /** Até quando está paga; `null` sem cobrança. */
  readonly pagaAte: Date | null;
}

export interface ProvedorCobranca {
  consultar(empresaId: string): Promise<Result<SituacaoDaCobranca>>;
}

// E-20 · Notificações e integrações -------------------------------------------------------------------------------

export interface Notificacao {
  readonly canal: Aberto<'email' | 'whatsapp' | 'push' | 'webhook'>;
  /** A conta que recebe, ou o id do destino da integração. Nunca o e-mail ou o telefone em claro. */
  readonly destino: string;
  /** Chave do modelo da mensagem (catálogo de textos, `t()`). */
  readonly modelo: string;
  readonly dados: Readonly<Record<string, string | number | boolean | null>>;
}

/** Envia uma notificação; um assinante de evento (`plataforma.eventos.assinantes`) a chama. */
export interface Notificador {
  enviar(notificacao: Notificacao): Promise<Result<void>>;
}

// E-21 · Impressora de cupom, leitor de código de barras e balança ------------------------------------------------

export interface LinhaDoCupom {
  readonly texto: string;
  readonly destaque?: boolean;
}

/** Um aparelho ligado ao tablet. Cada tipo oferece só a sua operação. */
export type Periferico =
  | { readonly tipo: 'impressora'; imprimir(linhas: readonly LinhaDoCupom[]): Promise<Result<void>> }
  /** Avisa cada código lido; devolve a função que para de ouvir. */
  | { readonly tipo: 'leitor'; ouvir(aoLer: (codigo: string) => void): () => void }
  /** O peso em gramas, a menor unidade da venda por peso (E-12). */
  | { readonly tipo: 'balanca'; pesar(): Promise<Result<number>> };
