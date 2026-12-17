// Parte de interface do módulo empresa (F8-T09, F8-T10, F8-T12; D-72).
import { Building2 } from 'lucide-react';
import type { ComponentType } from 'react';

import type { ModuloUiDef } from '@plataforma/registros/modulo';

export const UI_DA_EMPRESA: ModuloUiDef<ComponentType<{ size?: number }>> = {
  id: 'empresa',
  secoes: [
    {
      id: 'empresa',
      rotulo: 'shell.aba.empresa',
      ordem: 60,
      icone: Building2,
      acoesQualquer: ['assinatura.ver', 'loja.criar', 'auditoria.exportarEmpresa', 'auditoria.exportarLoja'],
      carregarTela: () => import('./ui/TelaDaEmpresa').then((m) => ({ default: m.TelaDaEmpresa })),
    },
  ],
};
