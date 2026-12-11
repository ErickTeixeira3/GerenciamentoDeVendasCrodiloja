// As telas das seções carregadas sob demanda (F4-T04): cada uma num bloco (`React.lazy`), com uma recarga se a carga
// falhar depois de um deploy (`recarga.ts`); `precarregarTelas` as baixa logo depois do login, para as seções abrirem
// mesmo sem rede. São de dois tipos:
// - as telas antigas (JS, sem tipos), vistas pelo shell em TypeScript (F4-T02.d): o TS deduz das props com valor
//   padrão tipos que não servem (`= []` vira `never[]`), então elas passam como estão, sem conferência, até a F5
//   reescrevê-las;
// - as telas dos módulos, pela `carregarTela` da seção (F5-T03.b2), que leem a sessão sozinhas.
import { lazy, type ComponentType } from 'react';

import { SECOES_DECLARADAS, type ComponenteDaSecao } from '../modulos.ui';
import { comRecarga } from '../recarga';

type TelaAntiga = ComponentType<Record<string, unknown>>;

const CARGAS = {
  vendas: comRecarga(() => import('../../components/Vendas/VendasList')),
  produtos: comRecarga(() => import('../../components/Produtos/ProdutosManager')),
  precos: comRecarga(() => import('../../components/RegrasPreco/RegrasPrecoView')),
};

const sobDemanda = (carga: () => Promise<{ default: unknown }>) =>
  lazy(carga as () => Promise<{ default: TelaAntiga }>);

const TELAS_DOS_MODULOS = new Map(
  SECOES_DECLARADAS.flatMap((s) => {
    if (!s.carregarTela) return [];
    const carga = comRecarga(s.carregarTela);
    return [[s.id, { carga, Tela: lazy<ComponenteDaSecao>(carga) }] as const];
  }),
);

/** A tela de módulo da seção, carregada sob demanda; `undefined` = a seção não tem (`Tela` ou tela antiga). */
export const telaDoModulo = (secao: string): ComponenteDaSecao | undefined => TELAS_DOS_MODULOS.get(secao)?.Tela;

/** Baixa as telas das seções antes de serem abertas (depois do login), para abrirem sem rede. */
export function precarregarTelas(): void {
  const cargas = [...Object.values(CARGAS), ...[...TELAS_DOS_MODULOS.values()].map((t) => t.carga)];
  for (const carga of cargas) void carga().catch(() => undefined);
}

export const ProdutosManager = sobDemanda(CARGAS.produtos);
export const RegrasPrecoView = sobDemanda(CARGAS.precos);
export const VendasList = sobDemanda(CARGAS.vendas);
