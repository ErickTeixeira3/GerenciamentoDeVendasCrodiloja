// Os registros do domínio montados como no app (F14-T02.b; plano §4.8): os testes usam os mesmos, congelados, no
// lugar das constantes que os módulos guardavam.
import { ACOES_DECLARADAS } from '@app/modulos';
import { congelarRegistrosDoDominio, criarRegistrosDoDominio } from '@app/registrosDoDominio';

export const REGISTROS = congelarRegistrosDoDominio(criarRegistrosDoDominio(), ACOES_DECLARADAS);

/** O que a entrada do `checkout@2` leva dos registros montados: os tipos de promoção e as formas de pagamento. */
export const REGISTROS_DO_CHECKOUT = {
  estrategiasDePromocao: REGISTROS.estrategiasDePromocao,
  formas: REGISTROS.formasDePagamento,
} as const;
