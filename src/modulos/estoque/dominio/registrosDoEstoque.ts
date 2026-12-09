// Registros do estoque (F2-T14; D-63, D-73; plano §4.8): tipos de movimento e o inicializador da empresa.
import { criarRegistro, type Registro } from '@plataforma/registros/registro';
import type { Inicializador } from '@plataforma/registros/inicializadores';

/** Como o movimento mexe no saldo: só entra, só sai, os dois (ajuste, transferência) ou grava um valor absoluto. */
export type SinalDoMovimento = 'entrada' | 'saida' | 'livre' | 'absoluto';

export interface TipoDeMovimento {
  readonly sinal: SinalDoMovimento;
  readonly exigeMotivo: boolean;
  /** Ação de `plataforma/acesso` que permite o movimento; `null` = só por script (migração). */
  readonly acao: string | null;
}

/**
 * Os tipos do plano (§4.8). A venda, a edição e o cancelamento mexem no estoque pelo `estoqueAplicado` da própria
 * venda, sem tipo de movimento. Entrada de compra (E-10) e perda ou vencimento (E-13) entram registrando-se.
 */
export function criarTiposDeMovimentoV1(): Registro<TipoDeMovimento> {
  return criarRegistro<TipoDeMovimento>('estoque.tiposDeMovimento')
    .registrar('AJUSTE', { sinal: 'livre', exigeMotivo: false, acao: 'estoque.ajustar' })
    .registrar('DEFINICAO', { sinal: 'absoluto', exigeMotivo: false, acao: 'estoque.definir' })
    .registrar('REPOSICAO', { sinal: 'entrada', exigeMotivo: false, acao: 'estoque.repor' })
    .registrar('TRANSFERENCIA', { sinal: 'livre', exigeMotivo: false, acao: 'estoque.transferir' })
    .registrar('INVENTARIO', { sinal: 'absoluto', exigeMotivo: false, acao: 'estoque.definir' })
    .registrar('MIGRACAO', { sinal: 'absoluto', exigeMotivo: false, acao: null });
}

export const TIPOS_DE_MOVIMENTO = criarTiposDeMovimentoV1().congelar();

/** A quantidade combina com o sinal do tipo? (`absoluto` não aceita negativo; `entrada`/`saida`, só o sinal certo.) */
export function quantidadeValidaParaMovimento(tipo: TipoDeMovimento, quantidade: number): boolean {
  if (!Number.isInteger(quantidade)) return false;
  switch (tipo.sinal) {
    case 'entrada':
      return quantidade > 0;
    case 'saida':
      return quantidade < 0;
    case 'absoluto':
      return quantidade >= 0;
    case 'livre':
      return quantidade !== 0;
  }
}

/** Nome e descrição do depósito criado junto com o primeiro (DepositosModal, "criar o principal automático"). */
export const DEPOSITO_PRINCIPAL = {
  nome: 'Depósito Principal',
  descricao: 'Estoque central e geral de mercadorias',
} as const;

/** Toda empresa nova nasce com o depósito principal e a configuração de estoque apontando para ele (D-73). */
export const INICIALIZADOR_DO_ESTOQUE: Inicializador = {
  modulo: 'estoque',
  escopo: 'empresa',
  criar: () => [
    { modulo: 'estoque', colecao: 'Depositos', id: 'principal', dados: { ...DEPOSITO_PRINCIPAL, padrao: true } },
    { modulo: 'estoque', colecao: 'Configuracoes', id: 'estoque', dados: { depositoPadraoId: 'principal' } },
  ],
};
