// Slot de KPIs do histórico de vendas preenchido pelo módulo de relatórios (F9-T02; D-73).
import { IndicadoresDoHistorico, type IndicadoresFormatados, type LucroDoHistorico } from '@modulos/vendas/publico/ui';
import type { DadosDoSlot } from '@plataforma/ui/layout/Slots';

export function SlotIndicadoresDoHistorico({ dados }: { readonly dados: DadosDoSlot }) {
  const indicadores = dados['indicadores'] as IndicadoresFormatados | undefined;
  if (!indicadores) return null;
  // O lucro sob pedido (F14-T04.c; D-105), só para quem vê custo.
  const lucro = dados['lucro'] as LucroDoHistorico | undefined;
  // Os indicadores que não puderam ser calculados, com o motivo (F14-T05).
  const erro = typeof dados['erro'] === 'string' ? dados['erro'] : null;
  return <IndicadoresDoHistorico indicadores={indicadores} lucro={lucro} erro={erro} />;
}
