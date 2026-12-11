// Parte de interface do módulo (F4-T08.b; D-72): as seções PDV e Vendas. Só `app/` importa este arquivo.
import { Receipt, ShoppingCart } from 'lucide-react';

import type { ModuloUiDef } from '@plataforma/registros/modulo';

export const UI_DE_VENDAS: ModuloUiDef<typeof ShoppingCart> = {
  id: 'vendas',
  secoes: [
    { id: 'pdv', aba: 'pdv', rotulo: 'shell.aba.pdv', ordem: 10, icone: ShoppingCart },
    { id: 'vendas', aba: 'vendas', rotulo: 'shell.aba.vendas', ordem: 20, icone: Receipt },
  ],
};
