// Parte de interface do módulo (F4-T08.b; D-72): a seção Regras de Preço (`precos`) e as abas internas dela. Só
// `app/` importa este arquivo. A tela antiga também mostra origens, promoções e pagamentos, até a F5 separá-las.
import { Sliders } from 'lucide-react';

import type { ModuloUiDef } from '@plataforma/registros/modulo';

export const UI_DA_PRECIFICACAO: ModuloUiDef<typeof Sliders> = {
  id: 'precificacao',
  secoes: [
    {
      id: 'precos',
      aba: 'regras',
      rotulo: 'shell.aba.regras',
      ordem: 40,
      icone: Sliders,
      subsecoes: { origens: 'origens', promocoes: 'promocoes', pagamentos: 'pagamentos' },
    },
  ],
};
