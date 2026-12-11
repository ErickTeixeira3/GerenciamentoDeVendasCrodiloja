// O layout da loja (F4-T02.d; antes a 2ª metade de `src/App.jsx`): barra, as seções e os modais globais. As seções vêm
// dos módulos (`modulos.ui.ts`, F4-T08.b): uma seção com `Tela` a monta; as de hoje são telas antigas, montadas aqui
// com as props que esperam (`telaAntiga`), até a F5 reescrevê-las.
// A seção e a aba interna vêm da URL (F4-T02.a e T02.c); cada seção monta na 1ª visita e depois só se esconde
// (`<Activity>`, F4-T02.b, M7), sem perder filtros e formulários. Desde a F4-T04, as telas das seções vêm sob demanda
// (`telasAntigas.ts`), com o carregamento enquanto chegam.
import { Activity, Suspense, useEffect, useState, type ReactNode } from 'react';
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
import type { ContaLogada } from '@plataforma/aplicacao/autenticacao';
import { t } from '@plataforma/i18n/t';
import { useValores } from '@plataforma/ui/dados/useValores';

import {
  ConfirmModal,
  EventosModal,
  PDVView,
  precarregarTelas,
  ProdutosManager,
  RegrasPrecoView,
  VendasList,
} from './telasAntigas';
import { TelaDeCarregamento } from './TelaDeCarregamento';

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
  const {
    categorias: categories,
    colecoes: collections,
    origens: events,
    depositos: deposits,
    produtos: products,
    vendas: sales,
    regras: priceRules,
    promocoes: promotions,
    formas: paymentDiscounts,
  } = useValores(sessao.colecoes, SEM_DADOS);

  // Origem e depósito selecionados: guardados por conta, empresa e loja e validados contra as listas (F4-T01.b, M15)
  const { origemAtual: currentEventId, depositoSelecionado } = useValores(sessao.selecoes, SEM_SELECOES);
  const setCurrentEventId = (id: string) => sessao.selecoes.origemAtual.escolher(id);
  const setDepositoSelecionado = (id: string) => sessao.selecoes.depositoSelecionado.escolher(id);

  // Depois do login, as telas das seções são baixadas antes de abertas, para abrirem sem rede (F4-T04).
  useEffect(() => precarregarTelas(), []);

  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [isHeaderHidden, setIsHeaderHidden] = useState(false);

  // Garante que o header nunca permaneça oculto fora de celular de lado (smartphone em landscape)
  useEffect(() => {
    const checkOrientationAndDevice = () => {
      const isLandscape = window.innerWidth > window.innerHeight;
      const isPhoneHeight = window.innerHeight <= 550;
      const isPhoneWidth = window.innerWidth <= 1050;
      if (!(isLandscape && isPhoneHeight && isPhoneWidth)) {
        setIsHeaderHidden(false);
      }
    };
    window.addEventListener('resize', checkOrientationAndDevice);
    window.addEventListener('orientationchange', checkOrientationAndDevice);
    return () => {
      window.removeEventListener('resize', checkOrientationAndDevice);
      window.removeEventListener('orientationchange', checkOrientationAndDevice);
    };
  }, []);

  const handleTabChange = (tab: string) => {
    const secao = secaoDaAba(tab);
    if (tab !== activeTab) navegar(caminhoDaSecao(onde, secao, subs[secao]));
    setIsHeaderHidden(false);
  };

  const abaInterna = (secao: Secao) => ({
    abaInterna: abaInternaDaSub(secao, subs[secao]),
    trocarAbaInterna: (aba: string) => navegar(caminhoDaSecao(onde, secao, subDaAbaInterna(secao, aba))),
  });

  const currentEvent = events.find((e) => e.id === currentEventId) || events[0];

  // As telas antigas das seções de hoje, com as props que cada uma espera (some na F5).
  const telaAntiga = (secao: string): ReactNode => {
    switch (secao) {
      case 'pdv':
        return (
          <PDVView
            products={products}
            categories={categories}
            deposits={deposits}
            priceRules={priceRules}
            promotions={promotions}
            paymentDiscounts={paymentDiscounts}
            sales={sales}
            currentEvent={currentEvent}
            user={user}
            onGoToProducts={() => handleTabChange('produtos')}
            isHeaderHidden={isHeaderHidden}
            setIsHeaderHidden={setIsHeaderHidden}
            carrinho={sessao.carrinho}
          />
        );
      case 'vendas':
        return (
          <VendasList
            sales={sales}
            events={events}
            currentEventId={currentEventId}
            products={products}
            categories={categories}
            collections={collections}
            priceRules={priceRules}
          />
        );
      case 'produtos':
        return (
          <ProdutosManager
            products={products}
            categories={categories}
            collections={collections}
            events={events}
            deposits={deposits}
            selectedDepositId={depositoSelecionado}
            setSelectedDepositId={setDepositoSelecionado}
            {...abaInterna('produtos')}
          />
        );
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
    <div
      style={{
        minHeight: '100dvh',
        height: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--bg-main)',
        overflow: 'hidden',
      }}
    >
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
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}>
        {SECOES_DECLARADAS.map(
          (s) =>
            visitadas.includes(s.aba) && (
              <Activity key={s.id} mode={modo(s.aba)}>
                <ErrorBoundary secao={t(s.rotulo)}>
                  <Suspense fallback={<TelaDeCarregamento />}>{s.Tela ? <s.Tela /> : telaAntiga(s.id)}</Suspense>
                </ErrorBoundary>
              </Activity>
            ),
        )}
      </main>

      {/* Modal de Gestão de Origens */}
      <EventosModal
        isOpen={isEventModalOpen}
        onClose={() => setIsEventModalOpen(false)}
        events={events}
        deposits={deposits}
        currentEventId={currentEventId}
        setCurrentEventId={setCurrentEventId}
      />

      {/* Modais de Confirmação na Tela */}
      <ConfirmModal />
    </div>
  );
}
