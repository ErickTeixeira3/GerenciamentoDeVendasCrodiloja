// Parte de interface do módulo (F5-T05, F7-T08; D-72, D-73): a aba Estoque e os slots do catálogo (abaixo do
// estoque no grafo). Só `app/` importa este arquivo.
import { Box } from 'lucide-react';
import type { ComponentType } from 'react';

import type { ModuloUiDef } from '@plataforma/registros/modulo';
import { telaSobDemanda } from '@plataforma/ui/carga/telaSobDemanda';
import type { ComponenteDeSlot } from '@plataforma/ui/layout/Slots';

const carregarSlotCard = () => import('./ui/slots/SlotEstoqueDoCard').then((m) => ({ default: m.SlotEstoqueDoCard }));
const carregarSlotDefinir = () =>
  import('./ui/slots/SlotDefinirEstoque').then((m) => ({ default: m.SlotDefinirEstoque }));

const SlotEstoqueDoCard = telaSobDemanda(carregarSlotCard);
const SlotDefinirEstoque = telaSobDemanda(carregarSlotDefinir);

export const UI_DO_ESTOQUE: ModuloUiDef<ComponentType<{ size?: number }>, ComponenteDeSlot> = {
  id: 'estoque',
  secoes: [],
  abas: [
    {
      secao: 'produtos',
      sub: 'estoque',
      ordem: 20,
      rotulo: 'estoque.aba',
      icone: Box,
      carregarTela: () => import('./ui/estoque/AbaDeEstoque'),
    },
  ],
  contribuicoesDeSlot: [
    {
      slot: 'catalogo.produto.card',
      contribuicao: { id: 'estoque.card', ordem: 10, componente: SlotEstoqueDoCard },
      precarregar: carregarSlotCard,
    },
    {
      slot: 'catalogo.produto.formulario',
      contribuicao: { id: 'estoque.definir', ordem: 10, componente: SlotDefinirEstoque },
      precarregar: carregarSlotDefinir,
    },
  ],
};
