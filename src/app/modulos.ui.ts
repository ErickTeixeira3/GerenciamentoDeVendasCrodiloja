// Partes de interface dos módulos ativos (F4-T08.b; D-62, D-72; plano §4.8): as seções do app, na ordem do menu.
// Separado de `modulos.ts`, que os scripts carregam no Node sem React. O router (`rotas.ts`), a Navbar e o AppShell
// leem daqui; um módulo novo aparece registrando o `modulo.ui.ts` dele nesta lista.
import type { ComponentType } from 'react';

import { UI_DO_ADMIN } from '@modulos/admin/modulo.ui';
import { UI_DO_CATALOGO } from '@modulos/catalogo/modulo.ui';
import { UI_DA_EMPRESA } from '@modulos/empresa/modulo.ui';
import { UI_DA_EQUIPE } from '@modulos/equipe/modulo.ui';
import { UI_DO_ESTOQUE } from '@modulos/estoque/modulo.ui';
import { UI_DE_PAGAMENTOS } from '@modulos/pagamentos/modulo.ui';
import { UI_DA_PRECIFICACAO } from '@modulos/precificacao/modulo.ui';
import { UI_DAS_PROMOCOES } from '@modulos/promocoes/modulo.ui';
import { UI_DE_RELATORIOS } from '@modulos/relatorios/modulo.ui';
import { UI_DE_VENDAS } from '@modulos/vendas/modulo.ui';
import {
  montarAbas,
  montarSecoes,
  montarSlots,
  type AbaDef,
  type ModuloUiDef,
  type SecaoDef,
} from '@plataforma/registros/modulo';
import type { PontosDeSlot } from '@plataforma/registros/slots';
import type { ComponenteDeSlot } from '@plataforma/ui/layout/Slots';

/** O componente de um ícone (recebe o tamanho) ou de uma tela (sem props: lê a sessão sozinha). */
export type ComponenteDaSecao = ComponentType<{ size?: number }>;
export type SecaoDoApp = SecaoDef<ComponenteDaSecao>;

export const MODULOS_DE_UI: readonly ModuloUiDef<ComponenteDaSecao, ComponenteDeSlot>[] = [
  UI_DE_VENDAS,
  UI_DO_CATALOGO,
  UI_DO_ESTOQUE,
  UI_DA_PRECIFICACAO,
  UI_DAS_PROMOCOES,
  UI_DE_PAGAMENTOS,
  UI_DE_RELATORIOS,
  UI_DA_EQUIPE,
  UI_DA_EMPRESA,
  UI_DO_ADMIN,
];

/** A interface montada: as seções, as abas e os slots de uma lista de módulos. */
export interface InterfaceDoApp {
  /** As seções, na ordem do menu, com o recurso do plano herdado do módulo (F14-T02.c). */
  readonly secoes: readonly SecaoDoApp[];
  /** As abas das seções, declaradas pelos módulos (F5-T05.a), por seção e na ordem da barra. */
  readonly abas: ReadonlyMap<string, readonly AbaDef<ComponenteDaSecao>[]>;
  /** Os slots declarados pelos módulos e preenchidos por quem está acima no grafo (F7-T08; D-73). */
  readonly slots: PontosDeSlot<ComponenteDeSlot>;
}

/**
 * Monta a interface de uma lista de módulos, como o app monta a dele (F14-T02.f): o teste de extensibilidade passa o
 * módulo de exemplo pela mesma montagem.
 */
export function montarInterfaceDoApp(
  modulos: readonly ModuloUiDef<ComponenteDaSecao, ComponenteDeSlot>[],
): InterfaceDoApp {
  const secoes = montarSecoes(modulos);
  return { secoes, abas: montarAbas(modulos, secoes), slots: montarSlots(modulos) };
}

const INTERFACE_DO_APP = montarInterfaceDoApp(MODULOS_DE_UI);

export const SECOES_DECLARADAS: readonly SecaoDoApp[] = INTERFACE_DO_APP.secoes;
export const ABAS_DECLARADAS: ReadonlyMap<string, readonly AbaDef<ComponenteDaSecao>[]> = INTERFACE_DO_APP.abas;
export const SLOTS_DECLARADOS: PontosDeSlot<ComponenteDeSlot> = INTERFACE_DO_APP.slots;
