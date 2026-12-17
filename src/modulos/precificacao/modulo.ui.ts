// Parte de interface do módulo (F4-T08.b; D-72): a seção Regras de Preço (`precos`). Só `app/` importa este arquivo.
// Desde a F5-T06, a seção tem tela própria, carregada sob demanda (`TelaDePrecos`: o título e a barra de abas), e a
// aba `origens` é daqui; as abas `promocoes` e `pagamentos` são declaradas pelos módulos delas (`AbaDef`, F5-T05.a).
import { Calendar, Sliders } from 'lucide-react';
import type { ComponentType } from 'react';

import type { ModuloUiDef } from '@plataforma/registros/modulo';

export const UI_DA_PRECIFICACAO: ModuloUiDef<ComponentType<{ size?: number }>> = {
  id: 'precificacao',
  secoes: [
    {
      id: 'precos',
      rotulo: 'shell.aba.regras',
      ordem: 40,
      icone: Sliders,
      acoesQualquer: ['regraPreco.editar', 'promocao.editar', 'pagamento.configurar'],
      carregarTela: () => import('./ui/precos/TelaDePrecos').then((m) => ({ default: m.TelaDePrecos })),
    },
  ],
  abas: [
    {
      secao: 'precos',
      sub: 'origens',
      ordem: 10,
      rotulo: 'precos.aba.origens',
      icone: Calendar,
      contagem: 'regras',
      acoesQualquer: ['regraPreco.editar'],
      carregarTela: () => import('./ui/precos/AbaDeOrigens').then((m) => ({ default: m.AbaDeOrigens })),
    },
  ],
};
