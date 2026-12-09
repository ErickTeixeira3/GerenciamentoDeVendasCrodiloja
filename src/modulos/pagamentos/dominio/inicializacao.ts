// Inicializador de pagamentos (F2-T14; D-73; plano §4.8): toda loja nova nasce com as formas de pagamento registradas,
// sem taxa e sem desconto. Tem o mesmo efeito do padrão que o app usa hoje quando a configuração não existe
// (firestoreService.js:1241-1258, `subscribePaymentDiscounts`, no formato antigo).
import type { Inicializador } from '@plataforma/registros/inicializadores';
import type { Registro } from '@plataforma/registros/registro';
import { normalizarFormasV1 } from './configuracao';
import { FORMAS_V1, type FormaDePagamento } from './formas';

export const criarInicializadorDePagamentos = (formas: Registro<FormaDePagamento> = FORMAS_V1): Inicializador => ({
  modulo: 'pagamentos',
  escopo: 'loja',
  criar: () => [
    { modulo: 'pagamentos', colecao: 'Configuracoes', id: 'formasPagamento', dados: normalizarFormasV1({}, formas) },
  ],
});

export const INICIALIZADOR_DE_PAGAMENTOS = criarInicializadorDePagamentos();
