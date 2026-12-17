// Portas para o módulo de relatórios preencher KPIs do histórico e ranking de categorias do PDV (F9-T02, F9-T03; D-68, D-73).
import type { Centavos } from '@plataforma/dominio/dinheiro';
import type { FiltroDeConsultaDeVendas } from './consultaHistorico';

export interface IndicadoresDeVendas {
  readonly faturamentoCentavos: Centavos;
  readonly semRegraCentavos: Centavos;
  readonly ticketCentavos: Centavos;
  readonly pedidos: number;
  readonly itens: number;
  readonly lucroCentavos: Centavos | null;
}

export interface FonteDeIndicadoresDeVendas {
  calcular(filtro: FiltroDeConsultaDeVendas, opcoes: { readonly veCusto: boolean }): Promise<IndicadoresDeVendas>;
}

export interface FonteDeRankingDeCategorias {
  obterRanking(agora: Date): Promise<Readonly<Record<string, number>>>;
}
