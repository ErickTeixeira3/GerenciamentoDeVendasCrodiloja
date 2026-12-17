// Parte de interface do módulo equipe (F8-T01; D-57, D-72).
import { Users } from 'lucide-react';
import type { ComponentType } from 'react';

import type { ModuloUiDef } from '@plataforma/registros/modulo';

export const UI_DA_EQUIPE: ModuloUiDef<ComponentType<{ size?: number }>> = {
  id: 'equipe',
  secoes: [
    {
      id: 'equipe',
      rotulo: 'shell.aba.equipe',
      ordem: 50,
      icone: Users,
      acoesQualquer: ['equipe.gerirEmpresa', 'equipe.gerirLojas', 'equipe.gerirVendedores'],
      carregarTela: () => import('./ui/TelaDeEquipe').then((m) => ({ default: m.TelaDeEquipe })),
    },
  ],
};
