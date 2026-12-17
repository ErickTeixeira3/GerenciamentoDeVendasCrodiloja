// Parte de interface do módulo (F5-T06.d; D-72, D-73): a aba "Formas de Pagamento" da seção Regras de Preço. O
// `app/` a registra (D-73: pagamentos fica abaixo da precificação no grafo). Só `app/` importa este arquivo.
import { CreditCard } from 'lucide-react';
import type { ComponentType } from 'react';

import type { ModuloUiDef } from '@plataforma/registros/modulo';

export const UI_DE_PAGAMENTOS: ModuloUiDef<ComponentType<{ size?: number }>> = {
  id: 'pagamentos',
  secoes: [],
  abas: [
    {
      secao: 'precos',
      sub: 'pagamentos',
      ordem: 30,
      rotulo: 'precos.aba.pagamentos',
      icone: CreditCard,
      acoesQualquer: ['pagamento.configurar'],
      carregarTela: () => import('./ui/formas/AbaDeFormas').then((m) => ({ default: m.AbaDeFormas })),
    },
  ],
};
