// Parte de interface do módulo (F4-T08.b; D-72): a seção Produtos e as abas do catálogo nela (F5-T05: lista,
// categorias e coleções; a aba de estoque é do módulo de estoque). Só `app/` importa este arquivo.
import { Package } from 'lucide-react';
import type { ComponentType } from 'react';

import type { ModuloUiDef } from '@plataforma/registros/modulo';
import type { ComponenteDeSlot } from '@plataforma/ui/layout/Slots';

export const UI_DO_CATALOGO: ModuloUiDef<ComponentType<{ size?: number }>, ComponenteDeSlot> = {
  id: 'catalogo',
  slots: ['catalogo.produto.card', 'catalogo.produto.formulario'],
  secoes: [
    {
      id: 'produtos',
      rotulo: 'shell.aba.produtos',
      ordem: 30,
      icone: Package,
      acoesQualquer: ['catalogo.editar', 'estoque.ajustar'],
      carregarTela: () => import('./ui/TelaDeProdutos').then((m) => ({ default: m.TelaDeProdutos })),
    },
  ],
  abas: [
    {
      secao: 'produtos',
      sub: 'lista',
      ordem: 10,
      rotulo: 'catalogo.aba.produtos',
      contagem: 'produtos',
      carregarTela: () => import('./ui/produtos/AbaDeProdutos'),
    },
    {
      secao: 'produtos',
      sub: 'categorias',
      ordem: 30,
      rotulo: 'catalogo.aba.categorias',
      contagem: 'categorias',
      acoesQualquer: ['catalogo.editar'],
      carregarTela: () => import('./ui/taxonomia/AbaDeCategorias'),
    },
    {
      secao: 'produtos',
      sub: 'colecoes',
      ordem: 40,
      rotulo: 'catalogo.aba.colecoes',
      contagem: 'colecoes',
      acoesQualquer: ['catalogo.editar'],
      carregarTela: () => import('./ui/taxonomia/AbaDeColecoes'),
    },
  ],
};
