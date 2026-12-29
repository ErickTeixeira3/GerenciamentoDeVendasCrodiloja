// Portas para o módulo de relatórios preencher KPIs do histórico e ranking de categorias do PDV (F9-T02, F9-T03; D-68, D-73).
import type { Centavos } from '@plataforma/dominio/dinheiro';
import type { Result } from '@plataforma/dominio/erros';
import type { FiltroDeConsultaDeVendas } from './consultaHistorico';

export interface IndicadoresDeVendas {
  readonly faturamentoCentavos: Centavos;
  readonly semRegraCentavos: Centavos;
  readonly ticketCentavos: Centavos;
  readonly pedidos: number;
  readonly itens: number;
}

export interface FonteDeIndicadoresDeVendas {
  calcular(filtro: FiltroDeConsultaDeVendas): Promise<IndicadoresDeVendas>;
  /**
   * O lucro bruto estimado do período, que lê as vendas dele: só sob pedido de quem vê custo (D-29) e só num período de
   * até 92 dias (D-91, D-105; F14-T04.c). Fora dele, a recusa vem com o código `relatorios.periodoDoLucro`.
   */
  calcularLucro(filtro: FiltroDeConsultaDeVendas): Promise<Result<Centavos>>;
}

export interface FonteDeRankingDeCategorias {
  obterRanking(agora: Date): Promise<Readonly<Record<string, number>>>;
}
