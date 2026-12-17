// Parte de interface do módulo (F5-T06.c; D-72, D-73): a aba "Promoções e Combos" da seção Regras de Preço (da
// precificação, abaixo deste módulo no grafo). Só `app/` importa este arquivo.
import { Sparkles } from 'lucide-react';
import type { ComponentType } from 'react';

import type { ModuloUiDef } from '@plataforma/registros/modulo';

export const UI_DAS_PROMOCOES: ModuloUiDef<ComponentType<{ size?: number }>> = {
  id: 'promocoes',
  secoes: [],
  abas: [
    {
      secao: 'precos',
      sub: 'promocoes',
      ordem: 20,
      rotulo: 'precos.aba.promocoes',
      icone: Sparkles,
      contagem: 'promocoes',
      acoesQualquer: ['promocao.editar'],
      carregarTela: () => import('./ui/promocoes/AbaDePromocoes').then((m) => ({ default: m.AbaDePromocoes })),
    },
  ],
};
