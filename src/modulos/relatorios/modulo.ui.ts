// Parte de interface do módulo de relatórios (F9-T02; D-72, D-73): preenche o slot de KPIs do histórico.
import type { ComponentType } from 'react';

import type { ModuloUiDef } from '@plataforma/registros/modulo';
import { telaSobDemanda } from '@plataforma/ui/carga/telaSobDemanda';
import type { ComponenteDeSlot } from '@plataforma/ui/layout/Slots';

const carregarSlotKpis = () =>
  import('./ui/SlotIndicadoresDoHistorico').then((m) => ({ default: m.SlotIndicadoresDoHistorico }));

const SlotIndicadoresDoHistorico = telaSobDemanda(carregarSlotKpis);

export const UI_DE_RELATORIOS: ModuloUiDef<ComponentType<{ size?: number }>, ComponenteDeSlot> = {
  id: 'relatorios',
  secoes: [],
  contribuicoesDeSlot: [
    {
      slot: 'vendas.historico.kpis',
      contribuicao: { id: 'relatorios.kpis', ordem: 10, componente: SlotIndicadoresDoHistorico },
      precarregar: carregarSlotKpis,
    },
  ],
};
