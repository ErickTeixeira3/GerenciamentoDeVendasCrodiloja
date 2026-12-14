// O layout da loja (F4-T02.d; antes a 2ª metade de `src/App.jsx`): barra, as seções e os modais globais. As seções vêm
// dos módulos (`modulos.ui.ts`, F4-T08.b): uma seção com `Tela` ou `carregarTela` a monta, e a tela lê a sessão
// sozinha (desde a F5-T03.b2, o PDV: as dependências pelo `ProvedorDoPdv` e o layout pelo `ProvedorDoLayout`; desde a
// F5-T04.a, Vendas, pelo `ProvedorDoHistorico`); as
// outras são telas antigas, montadas aqui com as props que esperam (`telaAntiga`), até a F5 reescrevê-las.
// A seção e a aba interna vêm da URL (F4-T02.a e T02.c); cada seção monta na 1ª visita e depois só se esconde
// (`<Activity>`, F4-T02.b, M7), sem perder filtros e formulários. Desde a F4-T04, as telas das seções vêm sob demanda
// (`telasAntigas.ts`), com o carregamento enquanto chegam.
import { Activity, Suspense, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';

import type { ComposicaoDaSessao, EmpresaELoja } from '../composicao';
import {
  abaDaSecao,
  abaInternaDaSub,
  caminhoDaSecao,
  lerRota,
  SECAO_INICIAL,
  type Secao,
  secaoDaAba,
  subDaAbaInterna,
} from '../rotas';
import { ErrorBoundary } from '../gates/ErrorBoundary';
import { SECOES_DECLARADAS } from '../modulos.ui';
import { Navbar } from './Navbar';
import { ProvedorDoCatalogo } from '@modulos/catalogo/publico/ui';
import { ProvedorDoEstoque } from '@modulos/estoque/publico/ui';
import { depositosDaTelaV1, OrigensModal, origensDaTelaV1 } from '@modulos/origens/publico/ui';
import {
  ProvedorDoHistorico,
  ProvedorDoPdv,
  type DependenciasDoHistorico,
  type DependenciasDoPdv,
} from '@modulos/vendas/publico/ui';
import type { ContaLogada } from '@plataforma/aplicacao/autenticacao';
import { t } from '@plataforma/i18n/t';
import { ConfirmDialog } from '@plataforma/ui/componentes/ConfirmDialog';
import { useValores } from '@plataforma/ui/dados/useValores';
import { useCelularDeitado } from '@plataforma/ui/hooks/useMediaQuery';
import type { LayoutDoApp } from '@plataforma/ui/layout/layout';
import type { AbasDaSecao } from '@plataforma/ui/layout/abas';
import { ProvedorDasAbas } from '@plataforma/ui/layout/ProvedorDasAbas';
import { ProvedorDoLayout } from '@plataforma/ui/layout/ProvedorDoLayout';

import { abasDaSecao, precarregarTelas, RegrasPrecoView, telaDoModulo } from './telasAntigas';
import { useDependenciasDeProdutos } from './dependenciasDeProdutos';
import { TelaDeCarregamento } from './TelaDeCarregamento';
import css from './AppShell.module.css';

// Antes da sessão abrir, as listas vazias de antes (F4-T01.c).
const SEM_DADOS = Object.freeze({
  categorias: [],
  colecoes: [],
  origens: [],
  depositos: [],
  produtos: [],
  vendas: [],
  regras: [],
  promocoes: [],
  formas: {},
});
const SEM_SELECOES = Object.freeze({ origemAtual: '', depositoSelecionado: 'all' });

interface Props {
  readonly sessao: ComposicaoDaSessao;
  readonly onde: EmpresaELoja;
  readonly user: ContaLogada;
}

export function AppShell({ sessao, onde, user }: Props) {
  const rota = lerRota(useLocation().pathname);
  const navegar = useNavigate();
  const secaoAtual: Secao = rota.tipo === 'loja' && rota.secao ? rota.secao : SECAO_INICIAL;
  const activeTab = abaDaSecao(secaoAtual);
  const [visitadas, setVisitadas] = useState<readonly string[]>(() => [activeTab]);
  if (!visitadas.includes(activeTab)) setVisitadas([...visitadas, activeTab]);
  const modo = (aba: string) => (aba === activeTab ? 'visible' : 'hidden');
  // A última aba interna de cada seção, para voltar a ela ao trocar de seção (F4-T02.c).
  const [subs, setSubs] = useState<Partial<Record<Secao, string>>>({});
  const subDaUrl = rota.tipo === 'loja' ? rota.sub : null;
  if (subDaUrl && subs[secaoAtual] !== subDaUrl) setSubs({ ...subs, [secaoAtual]: subDaUrl });

  // Dados do Firestore: as stores da sessão, um listener por coleção (F4-T01.c)
  const dados = useValores(sessao.colecoes, SEM_DADOS);
  const {
    categorias: categories,
    colecoes: collections,
    origens: events,
    depositos: deposits,
    produtos: products,
    regras: priceRules,
    promocoes: promotions,
    formas: paymentDiscounts,
  } = dados;

  // Origem e depósito selecionados: guardados por conta, empresa e loja e validados contra as listas (F4-T01.b, M15)
  const { origemAtual: currentEventId } = useValores(sessao.selecoes, SEM_SELECOES);
  const setCurrentEventId = (id: string) => sessao.selecoes.origemAtual.escolher(id);

  // Depois do login, as telas das seções são baixadas antes de abertas, para abrirem sem rede (F4-T04).
  useEffect(() => precarregarTelas(), []);

  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [isHeaderHidden, setIsHeaderHidden] = useState(false);

  // O cabeçalho só fica oculto em celular deitado: fora dele, volta a aparecer (F5-T02.d: pela consulta de mídia, no
  // lugar dos ouvintes de `resize` e `orientationchange`).
  const celularDeitado = useCelularDeitado();
  if (isHeaderHidden && !celularDeitado) setIsHeaderHidden(false);

  const handleTabChange = (tab: string) => {
    const secao = secaoDaAba(tab);
    if (tab !== activeTab) navegar(caminhoDaSecao(onde, secao, subs[secao]));
    setIsHeaderHidden(false);
  };

  // O layout e as dependências que as telas dos módulos leem sozinhas (F5-T03.b2).
  const layout: LayoutDoApp = {
    cabecalhoOculto: isHeaderHidden,
    definirCabecalhoOculto: setIsHeaderHidden,
    irParaSecao: (secao) => handleTabChange(abaDaSecao(secao)),
  };
  const dependenciasDoPdv = useMemo<DependenciasDoPdv>(
    () => ({
      listas: sessao.colecoes,
      origemAtual: sessao.selecoes.origemAtual,
      carrinho: sessao.carrinho,
      registrar: sessao.casosDeUso.vendas.registrar,
    }),
    [sessao],
  );
  const dependenciasDoHistorico = useMemo<DependenciasDoHistorico>(() => {
    const { vendas, origens, produtos, categorias, colecoes, regras } = sessao.colecoes;
    return {
      listas: { vendas, origens, produtos, categorias, colecoes, regras },
      origemAtual: sessao.selecoes.origemAtual,
      editar: sessao.casosDeUso.vendas.editar,
      cancelar: sessao.casosDeUso.vendas.cancelar,
    };
  }, [sessao]);

  const dependenciasDeProdutos = useDependenciasDeProdutos(sessao);

  // As abas de uma seção (F5-T05.a): as declaradas pelos módulos, a ativa pela URL (ou a última, ou a 1ª).
  const tamanhoDaColecao = (colecao: string) => {
    const valor: unknown = (dados as Readonly<Record<string, unknown>>)[colecao];
    return Array.isArray(valor) ? valor.length : undefined;
  };
  const abasDe = (secao: Secao): AbasDaSecao | null => {
    const abas = abasDaSecao(secao, tamanhoDaColecao);
    const primeira = abas[0];
    if (!primeira) return null;
    const pedida = subs[secao];
    return {
      abas,
      ativa: pedida && abas.some((a) => a.sub === pedida) ? pedida : primeira.sub,
      irPara: (sub) => navegar(caminhoDaSecao(onde, secao, sub)),
    };
  };

  const abaInterna = (secao: Secao) => ({
    abaInterna: abaInternaDaSub(secao, subs[secao]),
    trocarAbaInterna: (aba: string) => navegar(caminhoDaSecao(onde, secao, subDaAbaInterna(secao, aba))),
  });

  const origensDoModal = useMemo(() => origensDaTelaV1(events), [events]);
  const depositosDoModal = useMemo(() => depositosDaTelaV1(deposits), [deposits]);

  // As telas antigas das seções de hoje, com as props que cada uma espera (some na F5).
  const telaAntiga = (secao: string): ReactNode => {
    switch (secao) {
      case 'precos':
        return (
          <RegrasPrecoView
            priceRules={priceRules}
            promotions={promotions}
            paymentDiscounts={paymentDiscounts}
            events={events}
            categories={categories}
            collections={collections}
            products={products}
            currentEventId={currentEventId}
            setCurrentEventId={setCurrentEventId}
            onGoToPDV={() => handleTabChange('pdv')}
            onOpenNewEventModal={() => setIsEventModalOpen(true)}
            {...abaInterna('precos')}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className={css.shell}>
      {/* Topo / Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={handleTabChange}
        events={events}
        currentEventId={currentEventId}
        setCurrentEventId={setCurrentEventId}
        onOpenNewEventModal={() => setIsEventModalOpen(true)}
        user={user}
        isHeaderHidden={isHeaderHidden}
      />

      {/* Conteúdo Principal de acordo com a Aba */}
      <main className={css.conteudo}>
        <ProvedorDoLayout valor={layout}>
          <ProvedorDoPdv valor={dependenciasDoPdv}>
            <ProvedorDoHistorico valor={dependenciasDoHistorico}>
              <ProvedorDoCatalogo valor={dependenciasDeProdutos.catalogo}>
                <ProvedorDoEstoque valor={dependenciasDeProdutos.estoque}>
                  {SECOES_DECLARADAS.map((s) => {
                    const Tela = s.Tela ?? telaDoModulo(s.id);
                    const abas = abasDe(s.id);
                    const tela = Tela ? <Tela /> : telaAntiga(s.id);
                    return (
                      visitadas.includes(s.aba) && (
                        <Activity key={s.id} mode={modo(s.aba)}>
                          <ErrorBoundary secao={t(s.rotulo)}>
                            <Suspense fallback={<TelaDeCarregamento />}>
                              {abas ? <ProvedorDasAbas valor={abas}>{tela}</ProvedorDasAbas> : tela}
                            </Suspense>
                          </ErrorBoundary>
                        </Activity>
                      )
                    );
                  })}
                </ProvedorDoEstoque>
              </ProvedorDoCatalogo>
            </ProvedorDoHistorico>
          </ProvedorDoPdv>
        </ProvedorDoLayout>
      </main>

      {/* Gestão das origens (F5-T07): o rascunho fica na sessão, então o modal só monta aberto. */}
      <OrigensModal
        aberto={isEventModalOpen}
        aoFechar={() => setIsEventModalOpen(false)}
        origens={origensDoModal}
        depositos={depositosDoModal}
        origemAtual={currentEventId}
        escolherOrigem={setCurrentEventId}
        acoes={sessao.repositorios.origens}
        rascunho={sessao.rascunhos.origens}
      />

      {/* Modais de Confirmação na Tela */}
      <ConfirmDialog />
    </div>
  );
}
