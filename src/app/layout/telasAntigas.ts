// As telas antigas (JS, sem tipos) vistas pelo shell em TypeScript (F4-T02.d): o TS deduz das props com valor padrão
// tipos que não servem (`= []` vira `never[]`), então elas passam como estão, sem conferência, até a F5 reescrevê-las.
import type { ComponentType } from 'react';

import ConfirmModalJs from '../../components/Common/ConfirmModal';
import ToastContainerJs from '../../components/Common/ToastContainer';
import EventosModalJs from '../../components/Eventos/EventosModal';
import NavbarJs from '../../components/Navbar';
import PDVViewJs from '../../components/PDV/PDVView';
import ProdutosManagerJs from '../../components/Produtos/ProdutosManager';
import RegrasPrecoViewJs from '../../components/RegrasPreco/RegrasPrecoView';
import VendasListJs from '../../components/Vendas/VendasList';

type TelaAntiga = ComponentType<Record<string, unknown>>;
const tela = (componente: unknown) => componente as TelaAntiga;

export const ConfirmModal = tela(ConfirmModalJs);
export const ToastContainer = tela(ToastContainerJs);
export const EventosModal = tela(EventosModalJs);
export const Navbar = tela(NavbarJs);
export const PDVView = tela(PDVViewJs);
export const ProdutosManager = tela(ProdutosManagerJs);
export const RegrasPrecoView = tela(RegrasPrecoViewJs);
export const VendasList = tela(VendasListJs);
