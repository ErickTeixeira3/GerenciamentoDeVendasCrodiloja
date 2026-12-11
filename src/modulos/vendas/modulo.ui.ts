// Parte de interface do módulo (F4-T08.b; D-72): as seções PDV e Vendas. Só `app/` importa este arquivo.
// Desde a F5-T03.b2, a seção `pdv` tem tela própria, carregada sob demanda (`TelaDoPdv`); desde a F5-T04.a, a seção
// `vendas` também (`TelaDoHistorico`).
import { Receipt, ShoppingCart } from 'lucide-react';
import type { ComponentType } from 'react';

import type { ModuloUiDef } from '@plataforma/registros/modulo';

export const UI_DE_VENDAS: ModuloUiDef<ComponentType<{ size?: number }>> = {
  id: 'vendas',
  secoes: [
    {
      id: 'pdv',
      aba: 'pdv',
      rotulo: 'shell.aba.pdv',
      ordem: 10,
      icone: ShoppingCart,
      carregarTela: () => import('./ui/pdv/TelaDoPdv').then((m) => ({ default: m.TelaDoPdv })),
    },
    {
      id: 'vendas',
      aba: 'vendas',
      rotulo: 'shell.aba.vendas',
      ordem: 20,
      icone: Receipt,
      carregarTela: () => import('./ui/historico/TelaDoHistorico').then((m) => ({ default: m.TelaDoHistorico })),
    },
  ],
};
