// Parte de interface do módulo (F4-T08.b; D-72): a seção Produtos e as abas internas dela. Só `app/` importa este
// arquivo. A tela antiga também mostra o estoque (aba `estoque`), até a F5 separá-la.
import { Package } from 'lucide-react';

import type { ModuloUiDef } from '@plataforma/registros/modulo';

export const UI_DO_CATALOGO: ModuloUiDef<typeof Package> = {
  id: 'catalogo',
  secoes: [
    {
      id: 'produtos',
      aba: 'produtos',
      rotulo: 'shell.aba.produtos',
      ordem: 30,
      icone: Package,
      subsecoes: { lista: 'produtos', estoque: 'estoque', categorias: 'categorias', colecoes: 'colecoes' },
    },
  ],
};
