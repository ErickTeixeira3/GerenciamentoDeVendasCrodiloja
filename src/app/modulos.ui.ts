// Partes de interface dos módulos ativos (F4-T08.b; D-62, D-72; plano §4.8): as seções do app, na ordem do menu.
// Separado de `modulos.ts`, que os scripts carregam no Node sem React. O router (`rotas.ts`), a Navbar e o AppShell
// leem daqui; um módulo novo aparece registrando o `modulo.ui.ts` dele nesta lista.
import type { ComponentType } from 'react';

import { UI_DO_CATALOGO } from '@modulos/catalogo/modulo.ui';
import { UI_DO_ESTOQUE } from '@modulos/estoque/modulo.ui';
import { UI_DE_PAGAMENTOS } from '@modulos/pagamentos/modulo.ui';
import { UI_DA_PRECIFICACAO } from '@modulos/precificacao/modulo.ui';
import { UI_DAS_PROMOCOES } from '@modulos/promocoes/modulo.ui';
import { UI_DE_VENDAS } from '@modulos/vendas/modulo.ui';
import { montarAbas, montarSecoes, type AbaDef, type ModuloUiDef, type SecaoDef } from '@plataforma/registros/modulo';

/** O componente de um ícone (recebe o tamanho) ou de uma tela (sem props: lê a sessão sozinha). */
export type ComponenteDaSecao = ComponentType<{ size?: number }>;
export type SecaoDoApp = SecaoDef<ComponenteDaSecao>;

export const MODULOS_DE_UI: readonly ModuloUiDef<ComponenteDaSecao>[] = [
  UI_DE_VENDAS,
  UI_DO_CATALOGO,
  UI_DO_ESTOQUE,
  UI_DA_PRECIFICACAO,
  UI_DAS_PROMOCOES,
  UI_DE_PAGAMENTOS,
];

export const SECOES_DECLARADAS: readonly SecaoDoApp[] = montarSecoes(MODULOS_DE_UI);

/** As abas das seções, declaradas pelos módulos (F5-T05.a), por seção e na ordem da barra. */
export const ABAS_DECLARADAS: ReadonlyMap<string, readonly AbaDef<ComponenteDaSecao>[]> = montarAbas(
  MODULOS_DE_UI,
  SECOES_DECLARADAS,
);
