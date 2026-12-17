// As telas das seções carregadas sob demanda (F4-T04): cada uma num bloco (`React.lazy`), com uma recarga se a carga
// falhar depois de um deploy (`recarga.ts`); `precarregarTelas` as baixa logo depois do login, para as seções abrirem
// mesmo sem rede. Desde a F5-T06, todas são telas dos módulos, pela `carregarTela` da seção (F5-T03.b2) ou da aba
// (F5-T05.a), que leem a sessão sozinhas; as telas antigas saíram.
import { lazy } from 'react';

import type { AbaDef } from '@plataforma/registros/modulo';
import type { AbaDaSecao } from '@plataforma/ui/layout/abas';
import { t } from '@plataforma/i18n/t';

import { ABAS_DECLARADAS, MODULOS_DE_UI, SECOES_DECLARADAS, type ComponenteDaSecao } from '../modulos.ui';
import { comRecarga } from '../recarga';

const TELAS_DOS_MODULOS = new Map(
  SECOES_DECLARADAS.flatMap((s) => {
    if (!s.carregarTela) return [];
    const carga = comRecarga(s.carregarTela);
    return [[s.id, { carga, Tela: lazy<ComponenteDaSecao>(carga) }] as const];
  }),
);

// As telas das abas (F5-T05.a), do mesmo jeito: cada uma num bloco, com a recarga.
const TELAS_DAS_ABAS = new Map(
  [...ABAS_DECLARADAS.values()].flat().map((a) => {
    const carga = comRecarga(a.carregarTela);
    return [`${a.secao}/${a.sub}`, { carga, Tela: lazy<ComponenteDaSecao>(carga) }] as const;
  }),
);

/** As abas da seção para a tela dela, com o rótulo no idioma da loja e a contagem pela coleção que cada uma pede. */
export function abasDaSecao(
  secao: string,
  tamanhoDaColecao: (colecao: string) => number | undefined,
  permitida: (a: AbaDef<ComponenteDaSecao>) => boolean = () => true,
): AbaDaSecao[] {
  return (ABAS_DECLARADAS.get(secao) ?? []).filter(permitida).map((a) => ({
    sub: a.sub,
    rotulo: t(a.rotulo),
    icone: a.icone,
    contagem: a.contagem === undefined ? undefined : tamanhoDaColecao(a.contagem),
    Tela: TELAS_DAS_ABAS.get(`${secao}/${a.sub}`)!.Tela as ComponenteDaSecao,
  }));
}

/** A tela de módulo da seção, carregada sob demanda; `undefined` = a seção não tem (ou tem `Tela`). */
export const telaDoModulo = (secao: string): ComponenteDaSecao | undefined => TELAS_DOS_MODULOS.get(secao)?.Tela;

const CARGAS_DE_SLOTS = MODULOS_DE_UI.flatMap((m) => m.contribuicoesDeSlot ?? []).flatMap((c) =>
  c.precarregar ? [comRecarga(c.precarregar)] : [],
);

/** Baixa as telas das seções e dos slots antes de serem abertos (depois do login), para abrirem sem rede. */
export function precarregarTelas(): void {
  for (const { carga } of [...TELAS_DOS_MODULOS.values(), ...TELAS_DAS_ABAS.values()])
    void carga().catch(() => undefined);
  for (const carga of CARGAS_DE_SLOTS) void carga().catch(() => undefined);
}
