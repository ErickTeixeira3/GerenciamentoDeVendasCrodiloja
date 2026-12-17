// Slot de KPIs do histórico de vendas preenchido pelo módulo de relatórios (F9-T02; D-73).
import { IndicadoresDoHistorico, type IndicadoresFormatados } from '@modulos/vendas/publico/ui';
import type { DadosDoSlot } from '@plataforma/ui/layout/Slots';

export function SlotIndicadoresDoHistorico({ dados }: { readonly dados: DadosDoSlot }) {
  const indicadores = dados['indicadores'] as IndicadoresFormatados | undefined;
  if (!indicadores) return null;
  return <IndicadoresDoHistorico indicadores={indicadores} />;
}
