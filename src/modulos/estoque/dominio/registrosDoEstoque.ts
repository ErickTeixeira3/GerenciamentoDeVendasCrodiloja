// Registros do estoque (F2-T14; D-63, D-73; plano §4.8): os tipos de movimento. Os inicializadores da empresa e da loja
// ficam no `modulo.dados.ts` (F8-T09).
import { criarRegistro, type Registro } from '@plataforma/registros/registro';

/** Como o movimento mexe no saldo: só entra, só sai, os dois (ajuste) ou grava um valor absoluto. */
export type SinalDoMovimento = 'entrada' | 'saida' | 'livre' | 'absoluto';

export interface TipoDeMovimento {
  readonly sinal: SinalDoMovimento;
  readonly exigeMotivo: boolean;
  /** Ação de `plataforma/acesso` que permite o movimento; `null` = só por script (migração). */
  readonly acao: string | null;
}

/**
 * Os tipos do plano (§4.8). A venda, a edição e o cancelamento mexem no estoque pelo `estoqueAplicado` da própria
 * venda, sem tipo de movimento. Entrada de compra (E-10) e perda ou vencimento (E-13) entram registrando-se. As chaves
 * são os valores gravados em `MovimentosEstoque.tipo` (F15-T05.g, AF-76): um tipo novo entra também no esquema, nas
 * regras e no catálogo de textos (`estoque.movimentos.tipo.X`).
 */
export function criarTiposDeMovimentoV1(): Registro<TipoDeMovimento> {
  return criarRegistro<TipoDeMovimento>('estoque.tiposDeMovimento')
    .registrar('AJUSTE', { sinal: 'livre', exigeMotivo: false, acao: 'estoque.ajustar' })
    .registrar('DEFINICAO', { sinal: 'absoluto', exigeMotivo: false, acao: 'estoque.definir' })
    .registrar('REPOSICAO', { sinal: 'entrada', exigeMotivo: false, acao: 'estoque.repor' })
    .registrar('TRANSFERENCIA_SAIDA', { sinal: 'saida', exigeMotivo: false, acao: 'estoque.transferir' })
    .registrar('TRANSFERENCIA_ENTRADA', { sinal: 'entrada', exigeMotivo: false, acao: 'estoque.transferir' })
    .registrar('INVENTARIO', { sinal: 'absoluto', exigeMotivo: false, acao: 'estoque.definir' })
    .registrar('MIGRACAO', { sinal: 'absoluto', exigeMotivo: false, acao: null });
}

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
