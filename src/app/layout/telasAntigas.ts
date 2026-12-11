// As telas das seções carregadas sob demanda (F4-T04): cada uma num bloco (`React.lazy`), com uma recarga se a carga
// falhar depois de um deploy (`recarga.ts`); `precarregarTelas` as baixa logo depois do login, para as seções abrirem
// mesmo sem rede. São de dois tipos:
// - as telas antigas (JS, sem tipos), vistas pelo shell em TypeScript (F4-T02.d): o TS deduz das props com valor
//   padrão tipos que não servem (`= []` vira `never[]`), então elas passam como estão, sem conferência, até a F5
//   reescrevê-las;
// - as telas dos módulos, pela `carregarTela` da seção (F5-T03.b2), que leem a sessão sozinhas.
import { lazy, type ComponentType } from 'react';

import type { AbaDaSecao } from '@plataforma/ui/layout/abas';
import { t } from '@plataforma/i18n/t';

import { ABAS_DECLARADAS, SECOES_DECLARADAS, type ComponenteDaSecao } from '../modulos.ui';
import { comRecarga } from '../recarga';

type TelaAntiga = ComponentType<Record<string, unknown>>;

const CARGAS = {
  produtos: comRecarga(() => import('../../components/Produtos/ProdutosManager')),
  precos: comRecarga(() => import('../../components/RegrasPreco/RegrasPrecoView')),
};

const sobDemanda = (carga: () => Promise<{ default: unknown }>) =>
  lazy(carga as () => Promise<{ default: TelaAntiga }>);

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
export function abasDaSecao(secao: string, tamanhoDaColecao: (colecao: string) => number | undefined): AbaDaSecao[] {
  return (ABAS_DECLARADAS.get(secao) ?? []).map((a) => ({
    sub: a.sub,
    rotulo: t(a.rotulo),
    icone: a.icone,
    contagem: a.contagem === undefined ? undefined : tamanhoDaColecao(a.contagem),
    Tela: TELAS_DAS_ABAS.get(`${secao}/${a.sub}`)!.Tela as ComponenteDaSecao,
  }));
}

/** A tela de módulo da seção, carregada sob demanda; `undefined` = a seção não tem (`Tela` ou tela antiga). */
export const telaDoModulo = (secao: string): ComponenteDaSecao | undefined => TELAS_DOS_MODULOS.get(secao)?.Tela;

/** Baixa as telas das seções antes de serem abertas (depois do login), para abrirem sem rede. */
export function precarregarTelas(): void {
  const cargas = [
    ...Object.values(CARGAS),
    ...[...TELAS_DOS_MODULOS.values(), ...TELAS_DAS_ABAS.values()].map((m) => m.carga),
  ];
  for (const carga of cargas) void carga().catch(() => undefined);
}

export const ProdutosManager = sobDemanda(CARGAS.produtos);
export const RegrasPrecoView = sobDemanda(CARGAS.precos);
