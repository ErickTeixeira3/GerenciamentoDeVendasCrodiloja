// Campo de desconto do PDV no `checkout@1` (F2-T06; PDVVEN-13, PDVVEN-14; bug M6, documentado).
//
// Reproduz a máquina de hoje (PDVView:84-87, 267-296 e 861-937), que vivia em três refs e dois efeitos:
// - enquanto ninguém mexe, o campo mostra o desconto automático (promoções + forma de pagamento), em R$;
// - mexer no campo (valor ou R$/%) troca o automático pelo manual: o manual **substitui** o automático (M6);
// - se o automático **subir** depois disso, ele volta a mandar e a edição se perde (M6); se descer, o manual fica;
// - "⚡ Auto" restaura o automático; "⚡ Aplicar" põe o desconto padrão da regra da origem, que conta como edição.
// O `checkout@2` (F7-T01) troca tudo isto pela soma do manual aos automáticos (D-09).
import { arredondarMeioParaCima, bp, centavos, type Ajuste, type Centavos } from '@plataforma/dominio/dinheiro';

/** De onde veio o que está no campo; vai para a natureza do desconto. */
export type ModoDoCampo = 'AUTO' | 'MANUAL' | 'REGRA_ORIGEM';

export interface CampoDeDesconto {
  /** O que está no campo: R$ (centavos) ou % (pontos-base). */
  readonly entrada: Ajuste;
  readonly editado: boolean;
  /** Último automático visto: o efeito só age quando o automático muda. */
  readonly automaticoAnterior: Centavos;
  readonly modo: ModoDoCampo;
}

export const CAMPO_INICIAL: CampoDeDesconto = {
  entrada: { modo: 'valor', centavos: centavos(0) },
  editado: false,
  automaticoAnterior: centavos(0),
  modo: 'AUTO',
};

const comAutomatico = (campo: CampoDeDesconto, automatico: Centavos): CampoDeDesconto => ({
  ...campo,
  entrada: { modo: 'valor', centavos: automatico },
  editado: false,
  modo: 'AUTO',
});

const valorDaEntrada = (entrada: Ajuste): number => (entrada.modo === 'valor' ? entrada.centavos : entrada.bp);

/**
 * Os dois efeitos de hoje, na ordem em que o React os roda, depois de cada mudança no carrinho, nas promoções,
 * na configuração ou na forma de pagamento. `formaMudou` diz se a forma de pagamento acabou de mudar.
 */
export function sincronizarComAutomatico(
  campo: CampoDeDesconto,
  { carrinhoVazio, automatico, formaMudou }: { carrinhoVazio: boolean; automatico: Centavos; formaMudou: boolean },
): CampoDeDesconto {
  const automaticoMudou = automatico !== campo.automaticoAnterior;
  if (carrinhoVazio) {
    // O tipo (R$ ou %) não volta para R$: hoje o efeito só zera o número.
    const entrada: Ajuste =
      campo.entrada.modo === 'valor' ? { modo: 'valor', centavos: centavos(0) } : { modo: 'percentual', bp: bp(0) };
    return { entrada, editado: false, automaticoAnterior: centavos(0), modo: 'AUTO' };
  }
  let atual = campo;
  if (automaticoMudou) {
    if (!atual.editado || automatico > atual.automaticoAnterior) atual = comAutomatico(atual, automatico);
    atual = { ...atual, automaticoAnterior: automatico };
  }
  if ((formaMudou || automaticoMudou) && !atual.editado) atual = comAutomatico(atual, automatico);
  return atual;
}

/** Quem está no caixa digitou um número, em reais ou em %, conforme o tipo (negativo vira 0). */
export function digitarDesconto(campo: CampoDeDesconto, digitado: number): CampoDeDesconto {
  const n = Math.max(0, arredondarMeioParaCima((Number(digitado) || 0) * 100));
  const entrada: Ajuste =
    campo.entrada.modo === 'valor' ? { modo: 'valor', centavos: centavos(n) } : { modo: 'percentual', bp: bp(n) };
  return { ...campo, entrada, editado: true, modo: 'MANUAL' };
}

/** Botão R$/%: o mesmo número passa a valer no outro tipo (R$ 10 vira 10%: 1000 centavos, 1000 bp). */
export function alternarTipoDoDesconto(campo: CampoDeDesconto): CampoDeDesconto {
  const n = valorDaEntrada(campo.entrada);
  const entrada: Ajuste =
    campo.entrada.modo === 'valor' ? { modo: 'percentual', bp: bp(n) } : { modo: 'valor', centavos: centavos(n) };
  return { ...campo, entrada, editado: true, modo: 'MANUAL' };
}

/** "⚡ Auto": aparece quando o campo foi editado e há desconto automático. */
export const podeRestaurarAutomatico = (campo: CampoDeDesconto, automatico: Centavos): boolean =>
  campo.editado && automatico > 0;

export const restaurarAutomatico = (campo: CampoDeDesconto, automatico: Centavos): CampoDeDesconto =>
  comAutomatico(campo, automatico);

/** "⚡ Aplicar": aparece quando a regra da origem tem desconto padrão e o campo está zerado. */
export const podeAplicarDescontoDaRegra = (campo: CampoDeDesconto, descontoPadrao: Ajuste | null): boolean =>
  descontoPadrao !== null && valorDaEntrada(campo.entrada) === 0;

export const aplicarDescontoDaRegra = (campo: CampoDeDesconto, descontoPadrao: Ajuste): CampoDeDesconto => ({
  ...campo,
  entrada: descontoPadrao,
  editado: true,
  modo: 'REGRA_ORIGEM',
});
