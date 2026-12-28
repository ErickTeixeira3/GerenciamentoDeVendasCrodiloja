// Formas de pagamento (F2-T05; plano §4.8, registro de formas; PDVVEN-18, REGRA-30).
//
// Uma lista só, no lugar das 4 cópias de hoje (FormasPagamentoConfig, PDV, EditSaleModal e o padrão do service).
// Uma forma nova (vale-troca, fiado, Pix integrado) entra registrando-se, sem editar quem usa a lista.
import { criarRegistro, type ExigeRecurso, type Registro } from '@plataforma/registros/registro';

export interface FormaDePagamento extends ExigeRecurso {
  /** Rótulo curto, do PDV e da edição de venda ("Débito"). */
  readonly rotulo: string;
  /** Rótulo da tela de configuração ("Cartão de Débito"). */
  readonly rotuloCompleto: string;
  /** Cor de destaque: o token do tema (`var(--cor-forma-…)`, F5-T06.d; D-53), com a cor de hoje. */
  readonly cor: string;
  /** A forma pode ter taxa da operadora. */
  readonly temTaxa: boolean;
  /** Aceita parcelas (E-03). Nenhuma das de hoje divide a venda. */
  readonly aceitaParcelas: boolean;
}

const forma = (rotulo: string, rotuloCompleto: string, cor: string): FormaDePagamento => ({
  rotulo,
  rotuloCompleto,
  cor,
  temTaxa: true,
  aceitaParcelas: false,
});

/** As 4 formas de hoje, na ordem das telas. */
export function criarFormasV1(): Registro<FormaDePagamento> {
  return criarRegistro<FormaDePagamento>('pagamentos.formas')
    .registrar('pix', forma('Pix', 'Pix', 'var(--cor-forma-pix)'))
    .registrar('dinheiro', forma('Dinheiro', 'Dinheiro', 'var(--cor-forma-dinheiro)'))
    .registrar('debito', forma('Débito', 'Cartão de Débito', 'var(--cor-forma-debito)'))
    .registrar('credito', forma('Crédito', 'Cartão de Crédito', 'var(--cor-forma-credito)'));
}

/**
 * O registro das formas, montado na raiz de composição (F14-T02.b, plano §4.8) com as que as extensões registraram. O
 * nome serve às telas, que não importam os registros da plataforma.
 */
export type FormasDePagamento = Registro<FormaDePagamento>;

/** Rótulo curto da forma com acentuação ("Débito", "Crédito"), caindo no próprio id se desconhecida. */
export const rotuloDaForma = (id: string, formas: FormasDePagamento): string => formas.obter(id)?.rotulo ?? id;
