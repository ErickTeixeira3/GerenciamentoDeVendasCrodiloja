// Parte de interface do módulo (F5-T05; D-72, D-73): a aba Estoque da seção Produtos, que é do catálogo (abaixo do
// estoque no grafo). Só `app/` importa este arquivo.
import { Box } from 'lucide-react';
import type { ComponentType } from 'react';

import type { ModuloUiDef } from '@plataforma/registros/modulo';

export const UI_DO_ESTOQUE: ModuloUiDef<ComponentType<{ size?: number }>> = {
  id: 'estoque',
  secoes: [],
  abas: [
    {
      secao: 'produtos',
      sub: 'estoque',
      ordem: 20,
      rotulo: 'estoque.aba',
      icone: Box,
      carregarTela: () => import('./ui/estoque/AbaDeEstoque'),
    },
  ],
};
