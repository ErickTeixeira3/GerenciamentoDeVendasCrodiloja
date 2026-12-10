import React, { Activity, useState, useEffect } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import Navbar from './components/Navbar';
import PDVView from './components/PDV/PDVView';
import VendasList from './components/Vendas/VendasList';
import ProdutosManager from './components/Produtos/ProdutosManager';
import RegrasPrecoView from './components/RegrasPreco/RegrasPrecoView';
import EventosModal from './components/Eventos/EventosModal';
import LoginScreen from './components/Auth/LoginScreen';
import ToastContainer, { toast } from './components/Common/ToastContainer';
import ConfirmModal from './components/Common/ConfirmModal';
import { autenticacao } from './app/composicao.firebase';
import { useSessaoDaConta } from './app/useSessaoDaConta';
import { ProvedorDaSessao } from './plataforma/ui/sessao/ProvedorDaSessao';
import { useValores } from './plataforma/ui/dados/useValores';
import { abaDaSecao, abaInternaDaSub, caminhoDaSecao, destinoDaRota, lerRota, SECAO_INICIAL, secaoDaAba, subDaAbaInterna } from './app/rotas';

// Antes da sessão abrir, as listas vazias de antes (F4-T01.c).
const SEM_DADOS = Object.freeze({
  categorias: [], colecoes: [], origens: [], depositos: [], produtos: [],
  vendas: [], regras: [], promocoes: [], formas: {},
});
const SEM_SELECOES = Object.freeze({ origemAtual: '', depositoSelecionado: 'all' });

export default function App() {
  const [user, setUser] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  // Sessão da conta na loja (F4-T01.a): conta, empresa, loja e permissões, aberta depois do login.
  const sessao = useSessaoDaConta(user);

  // A seção vem da URL (F4-T02): `/e/{empresa}/l/{loja}/{secao}`; o botão voltar do aparelho troca de tela.
  const rota = lerRota(useLocation().pathname);
  const navegar = useNavigate();
  const activeTab = abaDaSecao(rota.tipo === 'loja' && rota.secao ? rota.secao : SECAO_INICIAL);
  // Seções mantidas (F4-T02.b, M7): cada tela monta na 1ª visita e depois só se esconde (`<Activity>`), sem perder filtros e formulários.
  const [visitadas, setVisitadas] = useState(() => [activeTab]);
  if (!visitadas.includes(activeTab)) setVisitadas([...visitadas, activeTab]);
  const modo = (aba) => (aba === activeTab ? 'visible' : 'hidden');
  // Sub-rotas (F4-T02.c): a última aba interna de cada seção, para voltar a ela ao trocar de seção.
  const [subs, setSubs] = useState({});
  const subDaUrl = rota.tipo === 'loja' && rota.secao ? rota.sub : null;
  if (subDaUrl && subs[rota.secao] !== subDaUrl) setSubs({ ...subs, [rota.secao]: subDaUrl });
  
  // Dados do Firestore: as stores da sessão, um listener por coleção (F4-T01.c)
  const {
    categorias: categories, colecoes: collections, origens: events, depositos: deposits, produtos: products,
    vendas: sales, regras: priceRules, promocoes: promotions, formas: paymentDiscounts,
  } = useValores(sessao?.colecoes ?? null, SEM_DADOS);

  // Origem e depósito selecionados: guardados por conta, empresa e loja e validados contra as listas (F4-T01.b, M15)
  const { origemAtual: currentEventId, depositoSelecionado } = useValores(sessao?.selecoes ?? null, SEM_SELECOES);
  const setCurrentEventId = (id) => sessao?.selecoes.origemAtual.escolher(id);
  const setDepositoSelecionado = (id) => sessao?.selecoes.depositoSelecionado.escolher(id);

  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [isHeaderHidden, setIsHeaderHidden] = useState(false);

  // Tema: Claro por padrão, com opção para Escuro
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('crodiloja_theme') || 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('crodiloja_theme', theme);
  }, [theme]);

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

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Monitora o estado de autenticação
  useEffect(() => {
    const unsubscribe = autenticacao().observarConta((conta) => {
      setUser(conta);
      setLoadingAuth(false);
    });
    return () => unsubscribe();
  }, []);

  // Um listener por coleção, com a sessão aberta (F4-T01.c)
  useEffect(() => {
    if (!sessao) return;
    // M8 (F1-T08): erro de listener vira um aviso fixo na tela, um por tipo de erro na sessão.
    const errosAvisados = new Set();
    const desligar = sessao.ligarColecoes((nome, error) => {
      const codigo = error?.code || 'erro-desconhecido';
      if (errosAvisados.has(codigo)) return;
      errosAvisados.add(codigo);
      toast.error(`Falha ao sincronizar os dados (${nome}: ${codigo}). Os dados na tela podem estar incompletos ou desatualizados. Recarregue a página; se o aviso continuar, fale com o administrador.`, 0);
    });
    return () => {
      desligar();
    };
  }, [sessao]);

  const onde = sessao ? { empresaId: sessao.contexto.empresaId, lojaId: sessao.contexto.lojaId } : null;
  const destino = loadingAuth || (user && !sessao) ? null : destinoDaRota(rota, Boolean(user), onde);
  if (destino) return <Navigate to={destino} replace />;

  // Carregamento inicial da autenticação e da sessão
  if (loadingAuth || (user && !sessao)) {
    return (
      <div style={{
        minHeight: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg-main)',
        color: 'var(--text-secondary)'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: '64px',
            height: '64px',
            borderRadius: '16px',
            background: 'var(--bg-surface-elevated)',
            border: '1px solid var(--border-strong)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '10px',
            marginBottom: '14px',
            boxShadow: 'var(--shadow-sm)'
          }}>
            <img 
              src="/logoCrodiloja.svg" 
              alt="Crodiloja" 
              className="crodiloja-logo" 
              style={{ width: '100%', height: '100%', objectFit: 'contain' }} 
            />
          </div>
          <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Carregando Crodiloja...</div>
        </div>
      </div>
    );
  }

  // Se não estiver logado, exibe a tela de login
  if (!user) {
    return <LoginScreen theme={theme} toggleTheme={toggleTheme} />;
  }

  const handleTabChange = (tab) => {
    if (tab !== activeTab) navegar(caminhoDaSecao(onde, secaoDaAba(tab), subs[secaoDaAba(tab)]));
    setIsHeaderHidden(false);
  };

  const abaInterna = (secao) => ({
    abaInterna: abaInternaDaSub(secao, subs[secao]),
    trocarAbaInterna: (aba) => navegar(caminhoDaSecao(onde, secao, subDaAbaInterna(secao, aba))),
  });
  const currentEvent = events.find((e) => e.id === currentEventId) || events[0];

  return (
    <ProvedorDaSessao store={sessao.sessao}>
    <div style={{
      minHeight: '100dvh',
      height: '100dvh',
      display: 'flex',
      flexDirection: 'column',
      background: 'var(--bg-main)',
      overflow: 'hidden'
    }}>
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
          <PDVView
            products={products}
            categories={categories}
            collections={collections}
            events={events}
            deposits={deposits}
            priceRules={priceRules}
            promotions={promotions}
            paymentDiscounts={paymentDiscounts}
            sales={sales}
            currentEvent={currentEvent}
            user={user}
            onGoToProducts={() => handleTabChange('produtos')}
            onGoToEvents={() => setIsEventModalOpen(true)}
            isHeaderHidden={isHeaderHidden}
            setIsHeaderHidden={setIsHeaderHidden}
            carrinho={sessao.carrinho}
          />
          </Activity>
        )}

        {visitadas.includes('vendas') && (
          <Activity mode={modo('vendas')}>
          <VendasList
            sales={sales}
            events={events}
            currentEventId={currentEventId}
            products={products}
            categories={categories}
            collections={collections}
            priceRules={priceRules}
          />
          </Activity>
        )}

        {visitadas.includes('produtos') && (
          <Activity mode={modo('produtos')}>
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
          </Activity>
        )}

        {visitadas.includes('regras') && (
          <Activity mode={modo('regras')}>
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
    </ProvedorDaSessao>
  );
}
