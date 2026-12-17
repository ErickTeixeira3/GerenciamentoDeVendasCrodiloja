// Parte de interface do módulo admin da plataforma (F8-T08, F8-T09, F8-T12; D-72).
import { Shield } from 'lucide-react';
import type { ComponentType } from 'react';

import type { ModuloUiDef } from '@plataforma/registros/modulo';

export const UI_DO_ADMIN: ModuloUiDef<ComponentType<{ size?: number }>> = {
  id: 'admin',
  secoes: [
    {
      id: 'admin',
      rotulo: 'shell.aba.admin',
      ordem: 70,
      icone: Shield,
      soAdmin: true,
      carregarTela: () => import('./ui/TelaDeAdmin').then((m) => ({ default: m.TelaDeAdmin })),
    },
  ],
};
