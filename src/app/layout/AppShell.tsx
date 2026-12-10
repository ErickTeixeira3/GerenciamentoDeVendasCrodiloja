// O layout da loja (F4-T02.d; antes a 2ª metade de `src/App.jsx`): barra, as 4 seções e os modais globais.
// A seção e a aba interna vêm da URL (F4-T02.a e T02.c); cada seção monta na 1ª visita e depois só se esconde
// (`<Activity>`, F4-T02.b, M7), sem perder filtros e formulários.
import { Activity, useEffect, useState } from 'react';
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
import type { ContaLogada } from '@plataforma/aplicacao/autenticacao';
import { useValores } from '@plataforma/ui/dados/useValores';

import {
  ConfirmModal,
  EventosModal,
  Navbar,
  PDVView,
  ProdutosManager,
  RegrasPrecoView,
  ToastContainer,
  VendasList,
} from './telasAntigas';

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
  readonly theme: 'light' | 'dark';
  readonly toggleTheme: () => void;
}

export function AppShell({ sessao, onde, user, theme, toggleTheme }: Props) {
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
        theme={theme}
        toggleTheme={toggleTheme}
      />

      {/* Conteúdo Principal de acordo com a Aba */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}>
        {visitadas.includes('pdv') && (
          <Activity mode={modo('pdv')}>
            <ErrorBoundary secao="PDV">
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
            </ErrorBoundary>
          </Activity>
        )}

        {visitadas.includes('vendas') && (
          <Activity mode={modo('vendas')}>
            <ErrorBoundary secao="Vendas">
              <VendasList
                sales={sales}
                events={events}
                currentEventId={currentEventId}
                products={products}
                categories={categories}
                collections={collections}
                priceRules={priceRules}
              />
            </ErrorBoundary>
          </Activity>
        )}

        {visitadas.includes('produtos') && (
          <Activity mode={modo('produtos')}>
            <ErrorBoundary secao="Produtos">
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
            </ErrorBoundary>
          </Activity>
        )}

        {visitadas.includes('regras') && (
          <Activity mode={modo('regras')}>
            <ErrorBoundary secao="Regras de Preço">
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
            </ErrorBoundary>
          </Activity>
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

      {/* Notificações em Tela (Toasts) */}
      <ToastContainer />

      {/* Modais de Confirmação na Tela */}
      <ConfirmModal />
    </div>
  );
}
