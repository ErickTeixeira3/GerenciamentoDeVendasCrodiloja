// As telas antigas (JS, sem tipos) vistas pelo shell em TypeScript (F4-T02.d): o TS deduz das props com valor padrão
// tipos que não servem (`= []` vira `never[]`), então elas passam como estão, sem conferência, até a F5 reescrevê-las.
// Desde a F4-T04, as 4 telas das seções são carregadas sob demanda, cada uma num bloco (`React.lazy`), com uma recarga
// se a carga falhar depois de um deploy (`recarga.ts`); `precarregarTelas` as baixa logo depois do login, para as
// seções abrirem mesmo sem rede.
import { lazy, type ComponentType } from 'react';

import ConfirmModalJs from '../../components/Common/ConfirmModal';
import EventosModalJs from '../../components/Eventos/EventosModal';
import { comRecarga } from '../recarga';

type TelaAntiga = ComponentType<Record<string, unknown>>;
const tela = (componente: unknown) => componente as TelaAntiga;

const CARGAS = {
  pdv: comRecarga(() => import('../../components/PDV/PDVView')),
  vendas: comRecarga(() => import('../../components/Vendas/VendasList')),
  produtos: comRecarga(() => import('../../components/Produtos/ProdutosManager')),
  precos: comRecarga(() => import('../../components/RegrasPreco/RegrasPrecoView')),
};

const sobDemanda = (carga: () => Promise<{ default: unknown }>) =>
  lazy(carga as () => Promise<{ default: TelaAntiga }>);

/** Baixa as telas das seções antes de serem abertas (depois do login), para abrirem sem rede. */
export function precarregarTelas(): void {
  for (const carga of Object.values(CARGAS)) void carga().catch(() => undefined);
}

export const ConfirmModal = tela(ConfirmModalJs);
export const EventosModal = tela(EventosModalJs);
export const PDVView = sobDemanda(CARGAS.pdv);
export const ProdutosManager = sobDemanda(CARGAS.produtos);
export const RegrasPrecoView = sobDemanda(CARGAS.precos);
export const VendasList = sobDemanda(CARGAS.vendas);
