import React, { useState, useMemo } from 'react';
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
  CheckCircle2, 
  AlertCircle,
  ArrowRight,
  ShoppingCart,
  Eye,
  DollarSign
} from 'lucide-react';
import { togglePriceRuleActive, deletePriceRule } from '../../services/firestoreService';
import { toast } from '../Common/ToastContainer';
import { confirmDialog } from '../Common/ConfirmModal';
import RegraPrecoModal from './RegraPrecoModal';

export default function RegrasPrecoView({
  priceRules = [],
  events = [],
  categories = [],
  collections = [],
  products = [],
  currentEventId,
  setCurrentEventId,
  onGoToPDV = () => {},
  onOpenNewEventModal = () => {}
}) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState(null);

  // Mapeamentos rápidos de ID para nomes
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

  // Lista ordenada de regras: ativas primeiro, depois por nome da origem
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

  // Métricas do Topo
  const totalActiveRules = useMemo(() => {
    return priceRules.filter(r => r.ativo !== false).length;
  }, [priceRules]);

  const totalCategoryOverrides = useMemo(() => {
    return priceRules.reduce((acc, r) => acc + Object.keys(r.precosPorCategoria || {}).length, 0);
  }, [priceRules]);

  const totalProductOverrides = useMemo(() => {
    return priceRules.reduce((acc, r) => acc + Object.keys(r.precosPorProduto || {}).length, 0);
  }, [priceRules]);

  // Ações
  const handleOpenCreate = () => {
    if (events.length === 0) {
      toast.warning("Você precisa criar pelo menos uma origem antes de cadastrar regras de preço!");
      onOpenNewEventModal();
      return;
    }
    if (unconfiguredEvents.length === 0) {
      toast.info("Todas as origens já possuem regras de preço cadastradas! Você pode editar as regras existentes.");
      return;
    }
    setEditingRule(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (rule) => {
    setEditingRule(rule);
    setIsModalOpen(true);
  };

  const handleToggleActive = async (rule, e) => {
    e.stopPropagation();
    try {
      await togglePriceRuleActive(rule.id, rule.ativo !== false);
      toast.info(rule.ativo !== false 
        ? `Regra de "${rule.origemNome || rule.eventoNome}" desativada (preços padrões serão usados no PDV).` 
        : `Regra de "${rule.origemNome || rule.eventoNome}" ativada!`);
    } catch (err) {
      toast.error("Erro ao alterar status da regra: " + err.message);
    }
  };

  const handleDeleteRule = async (rule, e) => {
    e.stopPropagation();
    const confirmed = await confirmDialog({
      title: "Excluir Regra de Preço",
      message: `Tem certeza que deseja excluir a regra de preço vinculada à origem "${rule.origemNome || rule.eventoNome}"? Os produtos voltarão aos preços padrões durante o período.`,
      confirmText: "Sim, excluir",
      cancelText: "Cancelar",
      danger: true
    });

    if (confirmed) {
      try {
        await deletePriceRule(rule.id);
        toast.success(`Regra de "${rule.origemNome || rule.eventoNome}" excluída.`);
      } catch (err) {
        toast.error("Erro ao excluir regra: " + err.message);
      }
    }
  };

  const handleUseInPDV = (rule, e) => {
    e.stopPropagation();
    if (rule.eventoId && setCurrentEventId) {
      setCurrentEventId(rule.eventoId);
      toast.success(`Origem "${rule.origemNome || rule.eventoNome}" selecionada! Abrindo PDV...`);
    }
    onGoToPDV();
  };

  return (
    <div style={{
      flex: 1,
      overflowY: 'auto',
      padding: '20px',
      maxWidth: '1050px',
      margin: '0 auto',
      width: '100%'
    }}>
      {/* Cabeçalho da Página */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '14px',
        marginBottom: '24px'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
              Regras de Preço
            </h1>
            <span className="badge badge-primary" style={{ fontSize: '11px' }}>
              Por Origem
            </span>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '4px' }}>
            Personalize comissões, descontos e preços fixos por categoria, coleção ou produto para feiras e origens específicas
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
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
          title={unconfiguredEvents.length === 0 && events.length > 0 ? "Todas as origens já possuem regras" : "Criar nova regra de preço"}
        >
          <Plus size={16} /> Nova Regra por Origem
        </button>
      </div>

      {/* Cards de Indicadores / KPIs */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '14px',
        marginBottom: '24px'
      }}>
        <div className="card-kpi">
          <div className="card-kpi-icon" style={{ background: 'rgba(217, 70, 239, 0.12)', color: 'var(--primary)' }}>
            <Sliders size={20} />
          </div>
          <div>
            <div className="card-kpi-label">REGRAS CONFIGURADAS</div>
            <div className="card-kpi-value">{priceRules.length}</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
              {totalActiveRules} ativa(s) no momento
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
              {unconfiguredEvents.length > 0 ? `${unconfiguredEvents.length} sem regra criada` : 'Todas com regra'}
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
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
              Com preço padrão na origem
            </div>
          </div>
        </div>

        <div className="card-kpi">
          <div className="card-kpi-icon" style={{ background: 'rgba(34, 197, 94, 0.12)', color: '#22c55e' }}>
            <Sparkles size={20} />
          </div>
          <div>
            <div className="card-kpi-label">PRODUTOS INDIVIDUAIS</div>
            <div className="card-kpi-value">{totalProductOverrides}</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
              Com preço exclusivo por origem
            </div>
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
            <h3 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>
              Nenhuma Regra de Preço Criada
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0, lineHeight: '1.5' }}>
              Crie regras personalizadas para origens ou feiras específicas. Você poderá definir comissão das vendas, desconto padrão da origem e preços específicos por categoria, coleção ou produto!
            </p>
          </div>

          <button
            onClick={handleOpenCreate}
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
            <Plus size={16} /> Criar Primeira Regra de Preço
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
                      {isActive ? 'Regra Ativa' : 'Regra Inativa'}
                    </span>
                  </div>

                  {/* Ações Rápidas */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={(e) => handleToggleActive(rule, e)}
                      title={isActive ? "Pausar regra temporariamente" : "Ativar regra no PDV"}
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
                      onClick={() => handleOpenEdit(rule)}
                      title="Editar configurações da regra"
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
                      title="Abrir PDV com esta origem selecionada"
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
                      onClick={(e) => handleDeleteRule(rule, e)}
                      title="Excluir regra de preço"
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
                  {/* Comissão */}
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

                  {/* Desconto */}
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
                      Desconto no PDV:{' '}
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
                  {/* Categorias */}
                  {catOverrides.length > 0 && (
                    <div>
                      <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '4px' }}>
                        PREÇOS POR CATEGORIA ({catOverrides.length})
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

                  {/* Coleções */}
                  {colOverrides.length > 0 && (
                    <div>
                      <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '4px' }}>
                        PREÇOS POR COLEÇÃO ({colOverrides.length})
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

                  {/* Produtos Específicos */}
                  {prodOverrides.length > 0 && (
                    <div>
                      <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '4px' }}>
                        PRODUTOS INDIVIDUAIS ({prodOverrides.length})
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {prodOverrides.slice(0, 8).map(([prodId, price]) => {
                          const p = productMap[prodId];
                          const origPrice = p?.preco || 0;
                          const diff = Number(price) - origPrice;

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
                              {diff !== 0 && (
                                <span style={{
                                  fontSize: '10px',
                                  fontWeight: 700,
                                  color: diff > 0 ? '#16a34a' : '#ef4444'
                                }}>
                                  ({diff > 0 ? `+${diff.toFixed(2).replace('.', ',')}` : diff.toFixed(2).replace('.', ',')})
                                </span>
                              )}
                            </span>
                          );
                        })}
                        {prodOverrides.length > 8 && (
                          <span style={{ fontSize: '11px', color: 'var(--text-muted)', alignSelf: 'center' }}>
                            +{prodOverrides.length - 8} outros produtos
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {catOverrides.length === 0 && colOverrides.length === 0 && prodOverrides.length === 0 && (
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                      Nenhum preço específico definido para categorias, coleções ou produtos (apenas comissão/desconto aplicáveis).
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de Criação / Edição de Regra */}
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
    </div>
  );
}
