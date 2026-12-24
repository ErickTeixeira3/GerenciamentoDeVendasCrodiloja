// Campo de desconto do PDV no `checkout@1` (F2-T06; PDVVEN-13, PDVVEN-14; bug M6, documentado).
//
// O `checkoutV1.ts` e o modo legado da edição (`edicaoV2.ts`) leem o campo assim, para recalcular as vendas
// gravadas pelo `checkout@1`: o manual **substitui** o automático (M6) e a natureza vem de `modo`.
// A máquina que o PDV de antes rodava no campo (sincronizar, digitar, alternar R$/%, restaurar e aplicar a regra)
// saiu na F13-T07: o PDV usa o `checkout@2` (F7-T01), que soma o manual aos automáticos (D-09).
import type { Ajuste, Centavos } from '@plataforma/dominio/dinheiro';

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
