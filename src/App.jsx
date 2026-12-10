import React, { useState, useEffect } from 'react';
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
import { 
  subscribeCategories, 
  subscribeCollections,
  subscribeEvents, 
  subscribeProducts, 
  subscribeSales,
  subscribeDeposits,
  subscribePriceRules,
  subscribePromotions,
  subscribePaymentDiscounts
} from './services/firestoreService';

export default function App() {
  const [user, setUser] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  // Sessão da conta na loja (F4-T01.a): conta, empresa, loja e permissões, aberta depois do login.
  const sessao = useSessaoDaConta(user);

  const [activeTab, setActiveTab] = useState('pdv'); // 'pdv', 'vendas', 'produtos'
  
  // Dados do Firestore
  const [categories, setCategories] = useState([]);
  const [collections, setCollections] = useState([]);
  const [events, setEvents] = useState([]);
  const [deposits, setDeposits] = useState([]);
  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [priceRules, setPriceRules] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [paymentDiscounts, setPaymentDiscounts] = useState({});

  // Origem selecionada
  const [currentEventId, setCurrentEventId] = useState(() => {
    return localStorage.getItem('crodiloja_event_id') || '';
  });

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

  // Escuta em tempo real no Firestore apenas com a sessão aberta
  useEffect(() => {
    if (!sessao) return;

    // M8 (F1-T08): erro de listener vira um aviso fixo na tela, um por tipo de erro na sessão.
    const errosAvisados = new Set();
    const avisarFalha = (nome) => (error) => {
      const codigo = error?.code || 'erro-desconhecido';
      if (errosAvisados.has(codigo)) return;
      errosAvisados.add(codigo);
      toast.error(`Falha ao sincronizar os dados (${nome}: ${codigo}). Os dados na tela podem estar incompletos ou desatualizados. Recarregue a página; se o aviso continuar, fale com o administrador.`, 0);
    };

    const unsubCat = subscribeCategories(setCategories, avisarFalha('Categorias'));
    const unsubCol = subscribeCollections(setCollections, avisarFalha('Coleções'));
    const unsubEv = subscribeEvents((list) => {
      setEvents(list);
      // A5 (F1-T03): lê a origem atual, não a capturada quando o listener abriu.
      if (list.length > 0) {
        setCurrentEventId((atual) => atual || list[0].id);
      }
    }, avisarFalha('Origens'));
    const unsubDep = subscribeDeposits(setDeposits, avisarFalha('Depósitos'));
    const unsubProd = subscribeProducts(setProducts, avisarFalha('Produtos'));
    const unsubSales = subscribeSales(setSales, avisarFalha('Vendas'));
    const unsubRules = subscribePriceRules(setPriceRules, avisarFalha('Regras de Preço'));
    const unsubPromos = subscribePromotions(setPromotions, avisarFalha('Promoções'));
    const unsubPayDesc = subscribePaymentDiscounts(setPaymentDiscounts, avisarFalha('Formas de Pagamento'));

    return () => {
      unsubCat();
      unsubCol();
      unsubEv();
      unsubDep();
      unsubProd();
      unsubSales();
      unsubRules();
      unsubPromos();
      unsubPayDesc();
    };
  }, [sessao]);

  // Salva a origem ativa no localStorage para não perder ao recarregar no tablet
  useEffect(() => {
    if (currentEventId) {
      localStorage.setItem('crodiloja_event_id', currentEventId);
    }
  }, [currentEventId]);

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
    setActiveTab(tab);
    setIsHeaderHidden(false);
  };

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
        {activeTab === 'pdv' && (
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
          />
        )}

        {activeTab === 'vendas' && (
          <VendasList
            sales={sales}
            events={events}
            currentEventId={currentEventId}
            products={products}
            categories={categories}
            collections={collections}
            priceRules={priceRules}
          />
        )}

        {activeTab === 'produtos' && (
          <ProdutosManager
            products={products}
            categories={categories}
            collections={collections}
            events={events}
            deposits={deposits}
          />
        )}

        {activeTab === 'regras' && (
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
          />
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
