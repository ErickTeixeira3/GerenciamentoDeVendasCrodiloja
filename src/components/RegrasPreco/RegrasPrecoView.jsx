import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  Sliders, 
  Plus, 
  Edit3, 
  Trash2, 
  Calendar, 
  Tag, 
  Layers, 
  Percent, 
  TrendingUp, 
  Sparkles, 
  CreditCard,
  Package,
  ShoppingCart
} from 'lucide-react';
import { 
  togglePriceRuleActive, 
  deletePriceRule,
  togglePromotionActive,
  deletePromotion,
  addPromotion
} from '../../services/firestoreService';
import { toast } from '../Common/ToastContainer';
import { confirmDialog } from '../Common/ConfirmModal';
import RegraPrecoModal from './RegraPrecoModal';
import PromocaoModal from './PromocaoModal';
import FormasPagamentoConfig from './FormasPagamentoConfig';

export default function RegrasPrecoView({
  priceRules = [],
  promotions = [],
  paymentDiscounts = {},
  events = [],
  categories = [],
  collections = [],
  products = [],
  currentEventId,
  setCurrentEventId,
  onGoToPDV = () => {},
  onOpenNewEventModal = () => {}
}) {
  const [activeTab, setActiveTab] = useState('origens'); // 'origens', 'promocoes', 'pagamentos'
  
  // Modais de Origem
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState(null);

  // Modais de Promoção
  const [isPromoModalOpen, setIsPromoModalOpen] = useState(false);
  const [editingPromotion, setEditingPromotion] = useState(null);

  // Mapeamentos rápidos
  const categoryMap = useMemo(() => {
    const map = {};
    categories.forEach(c => { map[c.id] = c.nome; });
    return map;
  }, [categories]);

  const collectionMap = useMemo(() => {
    const map = {};
    collections.forEach(c => { map[c.id] = c.nome; });
    return map;
  }, [collections]);

  const productMap = useMemo(() => {
    const map = {};
    products.forEach(p => { map[p.id] = p; });
    return map;
  }, [products]);

  // Lista ordenada de regras por origem
  const sortedRules = useMemo(() => {
    return [...priceRules].sort((a, b) => {
      const activeA = a.ativo !== false ? 1 : 0;
      const activeB = b.ativo !== false ? 1 : 0;
      if (activeA !== activeB) return activeB - activeA;
      return (a.origemNome || a.eventoNome || '').localeCompare(b.origemNome || b.eventoNome || '', 'pt-BR', { sensitivity: 'base' });
    });
  }, [priceRules]);

  // Origens que ainda não têm regra
  const configuredEventIds = useMemo(() => {
    return new Set(priceRules.map(r => r.origemId || r.eventoId));
  }, [priceRules]);

  const unconfiguredEvents = useMemo(() => {
    return events.filter(e => !configuredEventIds.has(e.id));
  }, [events, configuredEventIds]);

  // Métricas de Origens
  const totalActiveRules = useMemo(() => {
    return priceRules.filter(r => r.ativo !== false).length;
  }, [priceRules]);

  const totalCategoryOverrides = useMemo(() => {
    return priceRules.reduce((acc, r) => acc + Object.keys(r.precosPorCategoria || {}).length, 0);
  }, [priceRules]);

  const totalProductOverrides = useMemo(() => {
    return priceRules.reduce((acc, r) => acc + Object.keys(r.precosPorProduto || {}).length, 0);
  }, [priceRules]);

  // Métricas de Promoções
  const totalActivePromos = useMemo(() => {
    return promotions.filter(p => p.ativo !== false).length;
  }, [promotions]);

  // Ações - Origens
  const handleOpenCreateOriginRule = () => {
    if (events.length === 0) {
      toast.warning("Crie pelo menos uma origem antes de cadastrar regras de preço.");
      onOpenNewEventModal();
      return;
    }
    if (unconfiguredEvents.length === 0) {
      toast.info("Todas as origens já possuem regras de preço cadastradas.");
      return;
    }
    setEditingRule(null);
    setIsModalOpen(true);
  };

  const handleOpenEditOriginRule = (rule) => {
    setEditingRule(rule);
    setIsModalOpen(true);
  };

  const handleToggleOriginRuleActive = async (rule, e) => {
    e.stopPropagation();
    try {
      await togglePriceRuleActive(rule.id, rule.ativo !== false);
      toast.info(rule.ativo !== false 
        ? `Regra de "${rule.origemNome || rule.eventoNome}" pausada.` 
        : `Regra de "${rule.origemNome || rule.eventoNome}" ativada.`);
    } catch (err) {
      toast.error("Erro ao alterar status: " + err.message);
    }
  };

  const handleDeleteOriginRule = async (rule, e) => {
    e.stopPropagation();
    const confirmed = await confirmDialog({
      title: "Excluir Regra de Preço",
      message: `Excluir regra de "${rule.origemNome || rule.eventoNome}"?`,
      confirmText: "Sim, excluir",
      cancelText: "Cancelar",
      danger: true
    });

    if (confirmed) {
      try {
        await deletePriceRule(rule.id);
        toast.success(`Regra excluída.`);
      } catch (err) {
        toast.error("Erro ao excluir: " + err.message);
      }
    }
  };

  const handleUseInPDV = (rule, e) => {
    e.stopPropagation();
    if (rule.eventoId && setCurrentEventId) {
      setCurrentEventId(rule.eventoId);
    }
    onGoToPDV();
  };

  // Ações - Promoções
  const handleOpenCreatePromo = () => {
    setEditingPromotion(null);
    setIsPromoModalOpen(true);
  };

  const handleOpenEditPromo = (promo) => {
    setEditingPromotion(promo);
    setIsPromoModalOpen(true);
  };

  const handleTogglePromoActive = async (promo, e) => {
    e.stopPropagation();
    try {
      await togglePromotionActive(promo.id, promo.ativo !== false);
      toast.info(promo.ativo !== false ? `Promoção "${promo.nome}" desativada.` : `Promoção "${promo.nome}" ativada.`);
    } catch (err) {
      toast.error("Erro ao alterar status: " + err.message);
    }
  };

  const handleDeletePromo = async (promo, e) => {
    e.stopPropagation();
    const confirmed = await confirmDialog({
      title: "Excluir Promoção",
      message: `Excluir a promoção "${promo.nome}"?`,
      confirmText: "Sim, excluir",
      cancelText: "Cancelar",
      danger: true
    });

    if (confirmed) {
      try {
        await deletePromotion(promo.id);
        toast.success("Promoção excluída.");
      } catch (err) {
        toast.error("Erro ao excluir promoção: " + err.message);
      }
    }
  };

  const hasSeededRef = useRef(false);

  const handleSeedDefaultPromotions = async (silent = false) => {
    // Procura as categorias correspondentes se existirem
    const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
    const catAdesivos = categories.filter(c => norm(c.nome).includes('adesiv') || norm(c.nome).includes('cartela'));
    const catBottons = categories.filter(c => norm(c.nome).includes('boton') || norm(c.nome).includes('botton') || norm(c.nome).includes('botom'));

    const bottonsGrandes = catBottons.filter(c => norm(c.nome).includes('grand') || norm(c.nome).includes(' g') || norm(c.nome).endsWith('g') || norm(c.nome).includes('5.5') || norm(c.nome).includes('4.5') || norm(c.nome).includes('5cm') || norm(c.nome).includes('6cm'));
    const bottonsPequenos = catBottons.filter(c => norm(c.nome).includes('pequen') || norm(c.nome).includes(' p') || norm(c.nome).endsWith('p') || norm(c.nome).includes('3.5') || norm(c.nome).includes('3cm') || norm(c.nome).includes('2.5') || norm(c.nome).includes('4cm'));

    let alvoGrandesTipo = 'categoria';
    let alvoGrandesIds = bottonsGrandes.map(c => c.id);
    if (alvoGrandesIds.length === 0) {
      const prodsGrandes = products.filter(p => {
        const normName = norm(p.nome);
        const inBottonCat = catBottons.some(c => c.id === p.categoriaId);
        return inBottonCat && (normName.includes('grand') || normName.includes('4.5') || normName.includes('5.5') || normName.includes('5cm') || normName.includes('6cm'));
      });
      if (prodsGrandes.length > 0) {
        alvoGrandesTipo = 'produto';
        alvoGrandesIds = prodsGrandes.map(p => p.id);
      } else if (catBottons.length > 0) {
        alvoGrandesTipo = 'categoria';
        alvoGrandesIds = catBottons.map(c => c.id);
      }
    }

    let alvoPequenosTipo = 'categoria';
    let alvoPequenosIds = bottonsPequenos.map(c => c.id);
    if (alvoPequenosIds.length === 0) {
      const prodsPequenos = products.filter(p => {
        const normName = norm(p.nome);
        const inBottonCat = catBottons.some(c => c.id === p.categoriaId);
        return inBottonCat && (normName.includes('pequen') || normName.includes('3.5') || normName.includes('3cm') || normName.includes('2.5') || normName.includes('4cm'));
      });
      if (prodsPequenos.length > 0) {
        alvoPequenosTipo = 'produto';
        alvoPequenosIds = prodsPequenos.map(p => p.id);
      } else if (catBottons.length > 0) {
        alvoPequenosTipo = 'categoria';
        alvoPequenosIds = catBottons.map(c => c.id);
      }
    }

    try {
      await addPromotion({
        nome: "Combo 3 Cartelas de Adesivos",
        tipoAlvo: catAdesivos.length > 0 ? 'categoria' : 'geral',
        alvoIds: catAdesivos.map(c => c.id),
        quantidadeMinima: 3,
        modoAplicacao: 'lote',
        tipoDesconto: 'val',
        valorDesconto: 5,
        origemIds: ['todas'],
        ativo: true
      });

      await addPromotion({
        nome: "Combo 3 Bottons Grandes",
        tipoAlvo: alvoGrandesTipo,
        alvoIds: alvoGrandesIds,
        quantidadeMinima: 3,
        modoAplicacao: 'lote',
        tipoDesconto: 'val',
        valorDesconto: 5,
        origemIds: ['todas'],
        ativo: true
      });

      await addPromotion({
        nome: "Combo 5 Bottons Pequenos",
        tipoAlvo: alvoPequenosTipo,
        alvoIds: alvoPequenosIds,
        quantidadeMinima: 5,
        modoAplicacao: 'lote',
        tipoDesconto: 'val',
        valorDesconto: 5,
        origemIds: ['todas'],
        ativo: true
      });

      if (!silent) toast.success("Promoções padrões criadas com sucesso!");
    } catch (err) {
      if (!silent) toast.error("Erro ao carregar promoções padrões: " + err.message);
    }
  };

  // Se nenhuma promoção estiver cadastrada e as categorias já foram carregadas, cria as promoções padrões no banco
  useEffect(() => {
    if (promotions.length === 0 && categories.length > 0 && !hasSeededRef.current) {
      hasSeededRef.current = true;
      handleSeedDefaultPromotions(true);
    }
  }, [promotions.length, categories.length]);

  return (
    <div style={{
      flex: 1,
      overflowY: 'auto',
      padding: '20px',
      maxWidth: '1050px',
      margin: '0 auto',
      width: '100%'
    }}>
      {/* Top Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '14px',
        marginBottom: '20px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <h1 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
            Regras de Preço
          </h1>
        </div>

        {/* Action Button for Active Tab */}
        {activeTab === 'origens' && (
          <button
            onClick={handleOpenCreateOriginRule}
            disabled={events.length > 0 && unconfiguredEvents.length === 0}
            style={{
              background: (events.length > 0 && unconfiguredEvents.length === 0) ? 'var(--bg-surface-elevated)' : 'var(--primary)',
              color: (events.length > 0 && unconfiguredEvents.length === 0) ? 'var(--text-muted)' : '#fff',
              border: (events.length > 0 && unconfiguredEvents.length === 0) ? '1px solid var(--border-subtle)' : 'none',
              padding: '10px 18px',
              borderRadius: 'var(--radius-md)',
              fontWeight: 700,
              fontSize: '13px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: (events.length > 0 && unconfiguredEvents.length === 0) ? 'none' : 'var(--shadow-md)',
              cursor: (events.length > 0 && unconfiguredEvents.length === 0) ? 'not-allowed' : 'pointer'
            }}
          >
            <Plus size={16} /> Nova Regra por Origem
          </button>
        )}

        {activeTab === 'promocoes' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {promotions.length === 0 && (
              <button
                type="button"
                onClick={handleSeedDefaultPromotions}
                style={{
                  background: 'var(--bg-surface-elevated)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-strong)',
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-md)',
                  fontWeight: 600,
                  fontSize: '13px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <Sparkles size={15} color="var(--primary)" /> Carregar Promoções Padrões
              </button>
            )}

            <button
              onClick={handleOpenCreatePromo}
              style={{
                background: 'var(--primary)',
                color: '#fff',
                padding: '10px 18px',
                borderRadius: 'var(--radius-md)',
                fontWeight: 700,
                fontSize: '13px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: 'var(--shadow-md)'
              }}
            >
              <Plus size={16} /> Nova Promoção
            </button>
          </div>
        )}
      </div>

      {/* Tabs Switcher */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        padding: '4px',
        background: 'var(--bg-surface-elevated)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 'var(--radius-md)',
        marginBottom: '24px',
        width: 'fit-content'
      }}>
        <button
          type="button"
          onClick={() => setActiveTab('origens')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 16px',
            borderRadius: 'var(--radius-sm)',
            fontSize: '13px',
            fontWeight: 700,
            background: activeTab === 'origens' ? 'var(--primary)' : 'transparent',
            color: activeTab === 'origens' ? '#fff' : 'var(--text-secondary)'
          }}
        >
          <Calendar size={16} />
          <span>Preços por Origem</span>
          <span style={{
            fontSize: '11px',
            padding: '1px 6px',
            borderRadius: '999px',
            background: activeTab === 'origens' ? 'rgba(255, 255, 255, 0.25)' : 'var(--bg-surface-hover)',
            color: activeTab === 'origens' ? '#fff' : 'var(--text-muted)'
          }}>
            {priceRules.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('promocoes')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 16px',
            borderRadius: 'var(--radius-sm)',
            fontSize: '13px',
            fontWeight: 700,
            background: activeTab === 'promocoes' ? 'var(--primary)' : 'transparent',
            color: activeTab === 'promocoes' ? '#fff' : 'var(--text-secondary)'
          }}
        >
          <Sparkles size={16} />
          <span>Promoções e Combos</span>
          <span style={{
            fontSize: '11px',
            padding: '1px 6px',
            borderRadius: '999px',
            background: activeTab === 'promocoes' ? 'rgba(255, 255, 255, 0.25)' : 'var(--bg-surface-hover)',
            color: activeTab === 'promocoes' ? '#fff' : 'var(--text-muted)'
          }}>
            {promotions.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('pagamentos')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 16px',
            borderRadius: 'var(--radius-sm)',
            fontSize: '13px',
            fontWeight: 700,
            background: activeTab === 'pagamentos' ? 'var(--primary)' : 'transparent',
            color: activeTab === 'pagamentos' ? '#fff' : 'var(--text-secondary)'
          }}
        >
          <CreditCard size={16} />
          <span>Formas de Pagamento</span>
        </button>
      </div>

      {/* ABA 1: PREÇOS POR ORIGEM */}
      {activeTab === 'origens' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Cards de Indicadores / KPIs */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '14px'
          }}>
            <div className="card-kpi">
              <div className="card-kpi-icon" style={{ background: 'rgba(217, 70, 239, 0.12)', color: 'var(--primary)' }}>
                <Sliders size={20} />
              </div>
              <div>
                <div className="card-kpi-label">REGRAS CONFIGURADAS</div>
                <div className="card-kpi-value">{priceRules.length}</div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                  {totalActiveRules} ativa(s)
                </div>
              </div>
            </div>

            <div className="card-kpi">
              <div className="card-kpi-icon" style={{ background: 'rgba(59, 130, 246, 0.12)', color: '#3b82f6' }}>
                <Calendar size={20} />
              </div>
              <div>
                <div className="card-kpi-label">ORIGENS VINCULADAS</div>
                <div className="card-kpi-value">
                  {configuredEventIds.size} <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-muted)' }}>/ {events.length}</span>
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                  {unconfiguredEvents.length > 0 ? `${unconfiguredEvents.length} sem regra` : 'Todas com regra'}
                </div>
              </div>
            </div>

            <div className="card-kpi">
              <div className="card-kpi-icon" style={{ background: 'rgba(168, 85, 247, 0.12)', color: '#a855f7' }}>
                <Tag size={20} />
              </div>
              <div>
                <div className="card-kpi-label">CATEGORIAS CUSTOMIZADAS</div>
                <div className="card-kpi-value">{totalCategoryOverrides}</div>
              </div>
            </div>

            <div className="card-kpi">
              <div className="card-kpi-icon" style={{ background: 'rgba(34, 197, 94, 0.12)', color: '#22c55e' }}>
                <Sparkles size={20} />
              </div>
              <div>
                <div className="card-kpi-label">PRODUTOS INDIVIDUAIS</div>
                <div className="card-kpi-value">{totalProductOverrides}</div>
              </div>
            </div>
          </div>

          {/* Lista de Regras de Preço */}
          {sortedRules.length === 0 ? (
            <div style={{
              background: 'var(--bg-surface)',
              border: '1px dashed var(--border-strong)',
              borderRadius: '20px',
              padding: '48px 24px',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '14px'
            }}>
              <div style={{
                width: '64px',
                height: '64px',
                borderRadius: '20px',
                background: 'rgba(217, 70, 239, 0.1)',
                color: 'var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Sliders size={32} />
              </div>

              <div style={{ maxWidth: '460px' }}>
                <h3 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                  Nenhuma Regra de Origem Criada
                </h3>
              </div>

              <button
                onClick={handleOpenCreateOriginRule}
                style={{
                  background: 'var(--primary)',
                  color: '#fff',
                  padding: '10px 20px',
                  borderRadius: 'var(--radius-md)',
                  fontWeight: 700,
                  fontSize: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  marginTop: '6px',
                  boxShadow: 'var(--shadow-md)'
                }}
              >
                <Plus size={16} /> Criar Regra de Origem
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {sortedRules.map(rule => {
                const isActive = rule.ativo !== false;
                const isCurrentEvent = rule.eventoId === currentEventId;

                const catOverrides = Object.entries(rule.precosPorCategoria || {});
                const colOverrides = Object.entries(rule.precosPorColecao || {});
                const prodOverrides = Object.entries(rule.precosPorProduto || {});

                return (
                  <div
                    key={rule.id}
                    style={{
                      background: 'var(--bg-surface)',
                      border: isCurrentEvent ? '2px solid var(--primary)' : '1px solid var(--border-subtle)',
                      borderRadius: '16px',
                      padding: '20px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '16px',
                      boxShadow: 'var(--shadow-sm)',
                      opacity: isActive ? 1 : 0.72,
                      transition: 'all 0.2s ease'
                    }}
                  >
                    {/* Linha 1: Cabeçalho da Regra */}
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '10px',
                      borderBottom: '1px solid var(--border-subtle)',
                      paddingBottom: '14px'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          background: 'var(--bg-surface-elevated)',
                          padding: '4px 10px',
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid var(--border-strong)',
                          fontSize: '13px',
                          fontWeight: 700,
                          color: 'var(--text-primary)'
                        }}>
                          <Calendar size={15} color="var(--primary)" />
                          <span>{rule.origemNome || rule.eventoNome}</span>
                        </div>

                        {isCurrentEvent && (
                          <span className="badge badge-primary" style={{ fontSize: '11px' }}>
                            Origem Ativa no PDV
                          </span>
                        )}

                        <span 
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '3px 8px',
                            borderRadius: '999px',
                            fontSize: '11px',
                            fontWeight: 700,
                            background: isActive ? 'rgba(34, 197, 94, 0.15)' : 'rgba(148, 163, 184, 0.15)',
                            color: isActive ? '#16a34a' : 'var(--text-muted)'
                          }}
                        >
                          <span style={{
                            width: '6px',
                            height: '6px',
                            borderRadius: '50%',
                            background: isActive ? '#16a34a' : 'var(--text-muted)'
                          }} />
                          {isActive ? 'Ativa' : 'Pausada'}
                        </span>
                      </div>

                      {/* Ações */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <button
                          type="button"
                          onClick={(e) => handleToggleOriginRuleActive(rule, e)}
                          style={{
                            padding: '6px 10px',
                            borderRadius: 'var(--radius-sm)',
                            fontSize: '12px',
                            fontWeight: 600,
                            background: 'var(--bg-surface-elevated)',
                            border: '1px solid var(--border-subtle)',
                            color: 'var(--text-secondary)'
                          }}
                        >
                          {isActive ? 'Pausar' : 'Ativar'}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenEditOriginRule(rule)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '6px 12px',
                            borderRadius: 'var(--radius-sm)',
                            fontSize: '12px',
                            fontWeight: 600,
                            background: 'var(--primary)',
                            color: '#fff',
                            border: 'none'
                          }}
                        >
                          <Edit3 size={13} /> Editar
                        </button>

                        <button
                          type="button"
                          onClick={(e) => handleUseInPDV(rule, e)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '6px 10px',
                            borderRadius: 'var(--radius-sm)',
                            fontSize: '12px',
                            fontWeight: 600,
                            background: 'var(--bg-surface-elevated)',
                            border: '1px solid var(--border-subtle)',
                            color: 'var(--primary)'
                          }}
                        >
                          <ShoppingCart size={13} /> PDV
                        </button>

                        <button
                          type="button"
                          onClick={(e) => handleDeleteOriginRule(rule, e)}
                          style={{
                            padding: '6px 8px',
                            borderRadius: 'var(--radius-sm)',
                            background: 'transparent',
                            border: '1px solid var(--border-subtle)',
                            color: 'var(--danger)'
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    {/* Linha 2: Resumo de Comissões e Descontos */}
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '14px',
                      flexWrap: 'wrap',
                      fontSize: '13px'
                    }}>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '6px 12px',
                        borderRadius: 'var(--radius-sm)',
                        background: rule.comissaoPadrao?.valor ? 'rgba(34, 197, 94, 0.1)' : 'var(--bg-surface-elevated)',
                        border: '1px solid var(--border-subtle)',
                        color: rule.comissaoPadrao?.valor ? '#16a34a' : 'var(--text-muted)'
                      }}>
                        <TrendingUp size={15} />
                        <span>
                          Comissão:{' '}
                          {rule.comissaoPadrao?.valor ? (
                            <strong>
                              {rule.comissaoPadrao.tipo === 'pct' 
                                ? `${rule.comissaoPadrao.valor}%` 
                                : `R$ ${Number(rule.comissaoPadrao.valor).toFixed(2).replace('.', ',')}`}
                            </strong>
                          ) : (
                            'Nenhuma'
                          )}
                        </span>
                      </div>

                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '6px 12px',
                        borderRadius: 'var(--radius-sm)',
                        background: rule.descontoPadrao?.valor ? 'rgba(234, 179, 8, 0.12)' : 'var(--bg-surface-elevated)',
                        border: '1px solid var(--border-subtle)',
                        color: rule.descontoPadrao?.valor ? '#ca8a04' : 'var(--text-muted)'
                      }}>
                        <Percent size={15} />
                        <span>
                          Desconto PDV:{' '}
                          {rule.descontoPadrao?.valor ? (
                            <strong>
                              {rule.descontoPadrao.tipo === 'pct' 
                                ? `${rule.descontoPadrao.valor}%` 
                                : `R$ ${Number(rule.descontoPadrao.valor).toFixed(2).replace('.', ',')}`}
                            </strong>
                          ) : (
                            'Nenhum'
                          )}
                        </span>
                      </div>
                    </div>

                    {/* Linha 3: Sobrescritas configuradas */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {catOverrides.length > 0 && (
                        <div>
                          <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '4px' }}>
                            CATEGORIAS ({catOverrides.length})
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                            {catOverrides.map(([catId, price]) => (
                              <span
                                key={catId}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  padding: '3px 8px',
                                  borderRadius: 'var(--radius-sm)',
                                  background: 'var(--bg-surface-elevated)',
                                  border: '1px solid var(--border-subtle)',
                                  fontSize: '12px',
                                  color: 'var(--text-primary)'
                                }}
                              >
                                <Tag size={12} color="var(--primary)" />
                                <span>{categoryMap[catId] || 'Categoria'}:</span>
                                <strong style={{ color: 'var(--primary)' }}>
                                  R$ {Number(price).toFixed(2).replace('.', ',')}
                                </strong>
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {colOverrides.length > 0 && (
                        <div>
                          <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '4px' }}>
                            COLEÇÕES ({colOverrides.length})
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                            {colOverrides.map(([colId, price]) => (
                              <span
                                key={colId}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  padding: '3px 8px',
                                  borderRadius: 'var(--radius-sm)',
                                  background: 'var(--bg-surface-elevated)',
                                  border: '1px solid var(--border-subtle)',
                                  fontSize: '12px',
                                  color: 'var(--text-primary)'
                                }}
                              >
                                <Layers size={12} color="#a855f7" />
                                <span>{collectionMap[colId] || 'Coleção'}:</span>
                                <strong style={{ color: '#a855f7' }}>
                                  R$ {Number(price).toFixed(2).replace('.', ',')}
                                </strong>
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {prodOverrides.length > 0 && (
                        <div>
                          <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '4px' }}>
                            PRODUTOS ({prodOverrides.length})
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                            {prodOverrides.slice(0, 8).map(([prodId, price]) => {
                              const p = productMap[prodId];
                              return (
                                <span
                                  key={prodId}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    padding: '3px 8px',
                                    borderRadius: 'var(--radius-sm)',
                                    background: 'var(--bg-surface-elevated)',
                                    border: '1px solid var(--border-subtle)',
                                    fontSize: '12px',
                                    color: 'var(--text-primary)'
                                  }}
                                >
                                  <Sparkles size={12} color="#eab308" />
                                  <span>{p?.nome || 'Produto'}:</span>
                                  <strong style={{ color: 'var(--primary)' }}>
                                    R$ {Number(price).toFixed(2).replace('.', ',')}
                                  </strong>
                                </span>
                              );
                            })}
                            {prodOverrides.length > 8 && (
                              <span style={{ fontSize: '11px', color: 'var(--text-muted)', alignSelf: 'center' }}>
                                +{prodOverrides.length - 8} outros
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ABA 2: PROMOÇÕES E COMBOS POR QUANTIDADE */}
      {activeTab === 'promocoes' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Indicadores de Promoções */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '14px'
          }}>
            <div className="card-kpi">
              <div className="card-kpi-icon" style={{ background: 'rgba(56, 189, 248, 0.12)', color: 'var(--primary)' }}>
                <Sparkles size={20} />
              </div>
              <div>
                <div className="card-kpi-label">PROMOÇÕES CADASTRADAS</div>
                <div className="card-kpi-value">{promotions.length}</div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                  {totalActivePromos} ativa(s)
                </div>
              </div>
            </div>

            <div className="card-kpi">
              <div className="card-kpi-icon" style={{ background: 'rgba(34, 197, 94, 0.12)', color: '#22c55e' }}>
                <Tag size={20} />
              </div>
              <div>
                <div className="card-kpi-label">POR CATEGORIA</div>
                <div className="card-kpi-value">
                  {promotions.filter(p => p.tipoAlvo === 'categoria').length}
                </div>
              </div>
            </div>

            <div className="card-kpi">
              <div className="card-kpi-icon" style={{ background: 'rgba(168, 85, 247, 0.12)', color: '#a855f7' }}>
                <Layers size={20} />
              </div>
              <div>
                <div className="card-kpi-label">POR COLEÇÃO</div>
                <div className="card-kpi-value">
                  {promotions.filter(p => p.tipoAlvo === 'colecao').length}
                </div>
              </div>
            </div>

            <div className="card-kpi">
              <div className="card-kpi-icon" style={{ background: 'rgba(234, 179, 8, 0.12)', color: '#eab308' }}>
                <Package size={20} />
              </div>
              <div>
                <div className="card-kpi-label">POR PRODUTO</div>
                <div className="card-kpi-value">
                  {promotions.filter(p => p.tipoAlvo === 'produto').length}
                </div>
              </div>
            </div>
          </div>

          {/* Lista de Promoções */}
          {promotions.length === 0 ? (
            <div style={{
              background: 'var(--bg-surface)',
              border: '1px dashed var(--border-strong)',
              borderRadius: '20px',
              padding: '48px 24px',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '14px'
            }}>
              <div style={{
                width: '64px',
                height: '64px',
                borderRadius: '20px',
                background: 'rgba(56, 189, 248, 0.12)',
                color: 'var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Sparkles size={32} />
              </div>

              <div style={{ maxWidth: '460px' }}>
                <h3 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                  Nenhuma Promoção Criada
                </h3>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '6px', flexWrap: 'wrap', justifyContent: 'center' }}>
                <button
                  type="button"
                  onClick={handleSeedDefaultPromotions}
                  style={{
                    background: 'var(--bg-surface-elevated)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-strong)',
                    padding: '10px 18px',
                    borderRadius: 'var(--radius-md)',
                    fontWeight: 600,
                    fontSize: '13px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <Sparkles size={16} color="var(--primary)" /> Carregar Promoções Padrões
                </button>

                <button
                  onClick={handleOpenCreatePromo}
                  style={{
                    background: 'var(--primary)',
                    color: '#fff',
                    padding: '10px 20px',
                    borderRadius: 'var(--radius-md)',
                    fontWeight: 700,
                    fontSize: '14px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    boxShadow: 'var(--shadow-md)'
                  }}
                >
                  <Plus size={16} /> Criar Promoção
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {promotions.map(promo => {
                const isActive = promo.ativo !== false;
                const alvoCount = Array.isArray(promo.alvoIds) ? promo.alvoIds.length : 0;
                const isAllOrigins = !promo.origemIds || promo.origemIds.length === 0 || promo.origemIds.includes('todas');

                // Nomes dos alvos
                let alvoNomes = [];
                if (promo.tipoAlvo === 'categoria') {
                  alvoNomes = (promo.alvoIds || []).map(id => categoryMap[id]).filter(Boolean);
                } else if (promo.tipoAlvo === 'colecao') {
                  alvoNomes = (promo.alvoIds || []).map(id => collectionMap[id]).filter(Boolean);
                } else if (promo.tipoAlvo === 'produto') {
                  alvoNomes = (promo.alvoIds || []).map(id => productMap[id]?.nome).filter(Boolean);
                }

                return (
                  <div
                    key={promo.id}
                    style={{
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '16px',
                      padding: '18px 20px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '14px',
                      boxShadow: 'var(--shadow-sm)',
                      opacity: isActive ? 1 : 0.72,
                      transition: 'all 0.2s ease'
                    }}
                  >
                    {/* Top Row */}
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '10px'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '15px',
                          fontWeight: 700,
                          color: 'var(--text-primary)'
                        }}>
                          <Sparkles size={16} color="var(--primary)" />
                          <span>{promo.nome}</span>
                        </div>

                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '3px 8px',
                            borderRadius: '999px',
                            fontSize: '11px',
                            fontWeight: 700,
                            background: isActive ? 'rgba(34, 197, 94, 0.15)' : 'rgba(148, 163, 184, 0.15)',
                            color: isActive ? '#16a34a' : 'var(--text-muted)'
                          }}
                        >
                          <span style={{
                            width: '6px',
                            height: '6px',
                            borderRadius: '50%',
                            background: isActive ? '#16a34a' : 'var(--text-muted)'
                          }} />
                          {isActive ? 'Ativa' : 'Pausada'}
                        </span>

                        <span className="badge" style={{ fontSize: '11px' }}>
                          {promo.tipoAlvo === 'geral' ? 'Todo o Carrinho' : `${promo.tipoAlvo.toUpperCase()} (${alvoCount})`}
                        </span>

                        {isAllOrigins ? (
                          <span className="badge" style={{ fontSize: '11px' }}>
                            Todas as origens
                          </span>
                        ) : (
                          <span className="badge badge-primary" style={{ fontSize: '11px' }}>
                            {promo.origemIds.length} origem(ns)
                          </span>
                        )}
                      </div>

                      {/* Ações */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <button
                          type="button"
                          onClick={(e) => handleTogglePromoActive(promo, e)}
                          style={{
                            padding: '6px 10px',
                            borderRadius: 'var(--radius-sm)',
                            fontSize: '12px',
                            fontWeight: 600,
                            background: 'var(--bg-surface-elevated)',
                            border: '1px solid var(--border-subtle)',
                            color: 'var(--text-secondary)'
                          }}
                        >
                          {isActive ? 'Pausar' : 'Ativar'}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenEditPromo(promo)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '6px 12px',
                            borderRadius: 'var(--radius-sm)',
                            fontSize: '12px',
                            fontWeight: 600,
                            background: 'var(--primary)',
                            color: '#fff',
                            border: 'none'
                          }}
                        >
                          <Edit3 size={13} /> Editar
                        </button>

                        <button
                          type="button"
                          onClick={(e) => handleDeletePromo(promo, e)}
                          style={{
                            padding: '6px 8px',
                            borderRadius: 'var(--radius-sm)',
                            background: 'transparent',
                            border: '1px solid var(--border-subtle)',
                            color: 'var(--danger)'
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    {/* Regra Visual & Benefício */}
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      flexWrap: 'wrap',
                      background: 'var(--bg-surface-elevated)',
                      padding: '10px 14px',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '13px'
                    }}>
                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>Condição: </span>
                        <strong>
                          {promo.modoAplicacao === 'lote' 
                            ? `A cada ${promo.quantidadeMinima} itens` 
                            : `A partir de ${promo.quantidadeMinima} itens`}
                        </strong>
                      </div>

                      <div style={{ width: '1px', height: '14px', background: 'var(--border-subtle)' }} />

                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>Desconto: </span>
                        <strong style={{ color: '#16a34a' }}>
                          {promo.tipoDesconto === 'pct'
                            ? `${promo.valorDesconto}%`
                            : `R$ ${Number(promo.valorDesconto).toFixed(2).replace('.', ',')}`}
                        </strong>
                      </div>

                      {alvoNomes.length > 0 && (
                        <>
                          <div style={{ width: '1px', height: '14px', background: 'var(--border-subtle)' }} />
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                            <span style={{ color: 'var(--text-muted)' }}>Itens: </span>
                            {alvoNomes.slice(0, 4).map((nome, i) => (
                              <span
                                key={i}
                                style={{
                                  background: 'var(--bg-surface)',
                                  padding: '2px 6px',
                                  borderRadius: '4px',
                                  fontSize: '11px',
                                  fontWeight: 600,
                                  border: '1px solid var(--border-subtle)'
                                }}
                              >
                                {nome}
                              </span>
                            ))}
                            {alvoNomes.length > 4 && (
                              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                                +{alvoNomes.length - 4} outros
                              </span>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ABA 3: FORMAS DE PAGAMENTO */}
      {activeTab === 'pagamentos' && (
        <FormasPagamentoConfig paymentDiscounts={paymentDiscounts} />
      )}

      {/* Modal de Criação / Edição de Regra de Origem */}
      <RegraPrecoModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingRule(null);
        }}
        rule={editingRule}
        events={events}
        existingRules={priceRules}
        categories={categories}
        collections={collections}
        products={products}
      />

      {/* Modal de Criação / Edição de Promoção */}
      <PromocaoModal
        isOpen={isPromoModalOpen}
        onClose={() => {
          setIsPromoModalOpen(false);
          setEditingPromotion(null);
        }}
        promotion={editingPromotion}
        categories={categories}
        collections={collections}
        products={products}
        events={events}
      />
    </div>
  );
}
