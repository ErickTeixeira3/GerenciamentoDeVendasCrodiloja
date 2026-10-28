import React, { useState, useEffect, useMemo } from 'react';
import { 
  X, 
  Check, 
  Sparkles, 
  Calendar, 
  Tag, 
  Layers, 
  Percent, 
  DollarSign, 
  Search, 
  Trash2, 
  AlertCircle,
  HelpCircle,
  ArrowRight,
  TrendingUp,
  Sliders
} from 'lucide-react';
import { addPriceRule, updatePriceRule } from '../../services/firestoreService';
import { toast } from '../Common/ToastContainer';

// Helpers para manipulação de moeda
const parseCurrency = (val) => {
  if (typeof val === 'number') return val;
  if (!val) return 0;
  const cleaned = String(val)
    .replace('R$', '')
    .replace(/\s/g, '')
    .replace(/\./g, '')
    .replace(',', '.')
    .trim();
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : Math.round(num * 100) / 100;
};

const formatCurrency = (val) => {
  if (val === undefined || val === null || val === '') return '';
  const num = typeof val === 'number' ? val : parseCurrency(val);
  return `R$ ${num.toFixed(2).replace('.', ',')}`;
};

const handleMaskInput = (rawVal, onUpdate) => {
  const digits = String(rawVal).replace(/\D/g, '');
  if (!digits) {
    onUpdate('');
    return;
  }
  const num = parseInt(digits, 10) / 100;
  onUpdate(`R$ ${num.toFixed(2).replace('.', ',')}`);
};

export default function RegraPrecoModal({
  isOpen,
  onClose,
  rule = null, // Se for edição, recebe o objeto da regra; senão null
  events = [],
  existingRules = [],
  categories = [],
  collections = [],
  products = []
}) {
  const [activeTab, setActiveTab] = useState('geral'); // 'geral', 'categorias', 'colecoes', 'produtos'

  // Estados do Formulário
  const [eventoId, setEventoId] = useState('');
  const [nomeRegra, setNomeRegra] = useState('');
  
  // Comissão Padrão
  const [temComissao, setTemComissao] = useState(false);
  const [comissaoTipo, setComissaoTipo] = useState('pct'); // 'pct' (%) ou 'val' (R$)
  const [comissaoValor, setComissaoValor] = useState('');

  // Desconto Padrão
  const [temDesconto, setTemDesconto] = useState(false);
  const [descontoTipo, setDescontoTipo] = useState('pct'); // 'pct' (%) ou 'val' (R$)
  const [descontoValor, setDescontoValor] = useState('');

  // Preços por Categoria: { [catId]: "R$ 15,00" }
  const [precosCategoria, setPrecosCategoria] = useState({});

  // Preços por Coleção: { [colId]: "R$ 20,00" }
  const [precosColecao, setPrecosColecao] = useState({});

  // Preços por Produto: { [prodId]: "R$ 25,00" }
  const [precosProduto, setPrecosProduto] = useState({});

  // Filtros da aba de produtos
  const [prodSearch, setProdSearch] = useState('');
  const [prodCatFilter, setProdCatFilter] = useState('');
  const [prodColFilter, setProdColFilter] = useState('');
  const [onlyCustomizedProds, setOnlyCustomizedProds] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Inicializa os campos ao abrir para criar ou editar
  useEffect(() => {
    if (!isOpen) return;

    if (rule) {
      setEventoId(rule.eventoId || '');
      setNomeRegra(rule.nomeRegra || '');

      // Comissão
      if (rule.comissaoPadrao && rule.comissaoPadrao.valor > 0) {
        setTemComissao(true);
        setComissaoTipo(rule.comissaoPadrao.tipo || 'pct');
        setComissaoValor(
          rule.comissaoPadrao.tipo === 'val'
            ? formatCurrency(rule.comissaoPadrao.valor)
            : String(rule.comissaoPadrao.valor)
        );
      } else {
        setTemComissao(false);
        setComissaoTipo('pct');
        setComissaoValor('');
      }

      // Desconto
      if (rule.descontoPadrao && rule.descontoPadrao.valor > 0) {
        setTemDesconto(true);
        setDescontoTipo(rule.descontoPadrao.tipo || 'pct');
        setDescontoValor(
          rule.descontoPadrao.tipo === 'val'
            ? formatCurrency(rule.descontoPadrao.valor)
            : String(rule.descontoPadrao.valor)
        );
      } else {
        setTemDesconto(false);
        setDescontoTipo('pct');
        setDescontoValor('');
      }

      // Preços por Categoria
      const catMap = {};
      if (rule.precosPorCategoria) {
        Object.entries(rule.precosPorCategoria).forEach(([k, v]) => {
          if (v !== undefined && v !== null) catMap[k] = formatCurrency(v);
        });
      }
      setPrecosCategoria(catMap);

      // Preços por Coleção
      const colMap = {};
      if (rule.precosPorColecao) {
        Object.entries(rule.precosPorColecao).forEach(([k, v]) => {
          if (v !== undefined && v !== null) colMap[k] = formatCurrency(v);
        });
      }
      setPrecosColecao(colMap);

      // Preços por Produto
      const prodMap = {};
      if (rule.precosPorProduto) {
        Object.entries(rule.precosPorProduto).forEach(([k, v]) => {
          if (v !== undefined && v !== null) prodMap[k] = formatCurrency(v);
        });
      }
      setPrecosProduto(prodMap);

      setActiveTab('geral');
    } else {
      // Criação de nova regra: selecionar a primeira origem disponível que ainda não tenha regra
      const usedEventIds = new Set(existingRules.map(r => r.eventoId));
      const firstAvailable = events.find(e => !usedEventIds.has(e.id));
      
      setEventoId(firstAvailable ? firstAvailable.id : '');
      setNomeRegra('');
      setTemComissao(false);
      setComissaoTipo('pct');
      setComissaoValor('');
      setTemDesconto(false);
      setDescontoTipo('pct');
      setDescontoValor('');
      setPrecosCategoria({});
      setPrecosColecao({});
      setPrecosProduto({});
      setActiveTab('geral');
    }
  }, [isOpen, rule, events, existingRules]);

  // Origens elegíveis (para novo: origens sem regra cadastrada; para edição: origem atual)
  const availableEvents = useMemo(() => {
    const usedEventIds = new Set(
      existingRules
        .filter(r => !rule || r.id !== rule.id)
        .map(r => r.eventoId)
    );
    return events.filter(e => !usedEventIds.has(e.id));
  }, [events, existingRules, rule]);

  // Lista ordenada de categorias e coleções
  const sortedCategories = useMemo(() => {
    return [...categories].sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR', { sensitivity: 'base' }));
  }, [categories]);

  const sortedCollections = useMemo(() => {
    return [...collections].sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR', { sensitivity: 'base' }));
  }, [collections]);

  // Contagem de produtos por categoria e coleção
  const productCountPerCategory = useMemo(() => {
    const counts = {};
    products.forEach(p => {
      if (p.categoriaId) counts[p.categoriaId] = (counts[p.categoriaId] || 0) + 1;
    });
    return counts;
  }, [products]);

  const productCountPerCollection = useMemo(() => {
    const counts = {};
    products.forEach(p => {
      if (p.colecaoId) counts[p.colecaoId] = (counts[p.colecaoId] || 0) + 1;
    });
    return counts;
  }, [products]);

  // Filtragem de produtos para edição individual
  const filteredProducts = useMemo(() => {
    const term = prodSearch.toLowerCase().trim();
    return products.filter(p => {
      if (p.ativo === false) return false;
      const matchName = !term || (p.nome || '').toLowerCase().includes(term);
      const matchCat = !prodCatFilter || p.categoriaId === prodCatFilter;
      const matchCol = !prodColFilter || p.colecaoId === prodColFilter;
      const hasCustom = Boolean(precosProduto[p.id]);

      if (onlyCustomizedProds && !hasCustom) return false;

      return matchName && matchCat && matchCol;
    }).sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR', { sensitivity: 'base' }));
  }, [products, prodSearch, prodCatFilter, prodColFilter, onlyCustomizedProds, precosProduto]);

  // Contadores de regras ativas
  const countCustomCategories = Object.keys(precosCategoria).filter(k => parseCurrency(precosCategoria[k]) > 0).length;
  const countCustomCollections = Object.keys(precosColecao).filter(k => parseCurrency(precosColecao[k]) > 0).length;
  const countCustomProducts = Object.keys(precosProduto).filter(k => parseCurrency(precosProduto[k]) > 0).length;

  if (!isOpen) return null;

  const handleSave = async (e) => {
    e.preventDefault();
    if (!eventoId) {
      toast.warning("Selecione uma origem para esta regra de preço!");
      return;
    }

    const selectedEv = events.find(ev => ev.id === eventoId);

    // Validação da comissão
    let comissaoObj = null;
    if (temComissao) {
      const val = comissaoTipo === 'val' ? parseCurrency(comissaoValor) : parseFloat(String(comissaoValor).replace(',', '.'));
      if (isNaN(val) || val <= 0) {
        toast.warning("Informe um valor válido para a comissão padrão!");
        setActiveTab('geral');
        return;
      }
      comissaoObj = {
        tipo: comissaoTipo,
        valor: val
      };
    }

    // Validação do desconto
    let descontoObj = null;
    if (temDesconto) {
      const val = descontoTipo === 'val' ? parseCurrency(descontoValor) : parseFloat(String(descontoValor).replace(',', '.'));
      if (isNaN(val) || val <= 0) {
        toast.warning("Informe um valor válido para o desconto padrão!");
        setActiveTab('geral');
        return;
      }
      descontoObj = {
        tipo: descontoTipo,
        valor: val
      };
    }

    // Limpeza dos mapas de preços: grava apenas números > 0
    const cleanCategorias = {};
    Object.entries(precosCategoria).forEach(([k, v]) => {
      const num = parseCurrency(v);
      if (num > 0) cleanCategorias[k] = num;
    });

    const cleanColecoes = {};
    Object.entries(precosColecao).forEach(([k, v]) => {
      const num = parseCurrency(v);
      if (num > 0) cleanColecoes[k] = num;
    });

    const cleanProdutos = {};
    Object.entries(precosProduto).forEach(([k, v]) => {
      const num = parseCurrency(v);
      if (num > 0) cleanProdutos[k] = num;
    });

    const payload = {
      eventoId,
      eventoNome: selectedEv?.nome || "Origem",
      origemId: eventoId,
      origemNome: selectedEv?.nome || "Origem",
      nomeRegra: nomeRegra.trim() || `Regra - ${selectedEv?.nome || 'Origem'}`,
      ativo: rule ? (rule.ativo !== false) : true,
      comissaoPadrao: comissaoObj,
      descontoPadrao: descontoObj,
      precosPorCategoria: cleanCategorias,
      precosPorColecao: cleanColecoes,
      precosPorProduto: cleanProdutos
    };

    try {
      setIsSubmitting(true);
      if (rule) {
        await updatePriceRule(rule.id, payload);
        toast.success(`Regra de preço para "${payload.eventoNome}" atualizada com sucesso!`);
      } else {
        await addPriceRule(payload);
        toast.success(`Regra de preço para "${payload.eventoNome}" criada com sucesso!`);
      }
      onClose();
    } catch (err) {
      console.error("Erro ao salvar regra:", err);
      toast.error("Erro ao salvar regra: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0, 0, 0, 0.78)',
      backdropFilter: 'blur(5px)',
      zIndex: 80,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px'
    }}>
      <div style={{
        background: 'var(--bg-surface)',
        border: '1px solid var(--border-strong)',
        borderRadius: '20px',
        width: '100%',
        maxWidth: '860px',
        maxHeight: '92vh',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
        overflow: 'hidden'
      }} className="animate-fade-in">
        
        {/* Cabeçalho */}
        <div style={{
          padding: '18px 24px',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'var(--bg-surface-elevated)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '38px',
              height: '38px',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(217, 70, 239, 0.15)',
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Sliders size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: '18px', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                {rule ? 'Editar Regra de Preço' : 'Nova Regra de Preço por Origem'}
              </h2>
              <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-secondary)' }}>
                Configure comissão, descontos e preços personalizados para esta origem
              </p>
            </div>
          </div>

          <button 
            type="button" 
            onClick={onClose}
            style={{
              background: 'transparent',
              color: 'var(--text-muted)',
              padding: '6px',
              borderRadius: 'var(--radius-sm)'
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Abas Internas */}
        <div style={{
          display: 'flex',
          borderBottom: '1px solid var(--border-subtle)',
          background: 'var(--bg-surface)',
          padding: '0 16px',
          overflowX: 'auto',
          gap: '4px'
        }}>
          <button
            type="button"
            onClick={() => setActiveTab('geral')}
            style={{
              padding: '12px 16px',
              fontSize: '13px',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: 'transparent',
              borderBottom: activeTab === 'geral' ? '2px solid var(--primary)' : '2px solid transparent',
              color: activeTab === 'geral' ? 'var(--primary)' : 'var(--text-secondary)',
              whiteSpace: 'nowrap'
            }}
          >
            <Calendar size={15} />
            <span>1. Origem & Comissões</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('categorias')}
            style={{
              padding: '12px 16px',
              fontSize: '13px',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: 'transparent',
              borderBottom: activeTab === 'categorias' ? '2px solid var(--primary)' : '2px solid transparent',
              color: activeTab === 'categorias' ? 'var(--primary)' : 'var(--text-secondary)',
              whiteSpace: 'nowrap'
            }}
          >
            <Tag size={15} />
            <span>2. Preço por Categoria</span>
            {countCustomCategories > 0 && (
              <span className="badge badge-primary" style={{ fontSize: '10px', padding: '1px 6px' }}>
                {countCustomCategories}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('colecoes')}
            style={{
              padding: '12px 16px',
              fontSize: '13px',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: 'transparent',
              borderBottom: activeTab === 'colecoes' ? '2px solid var(--primary)' : '2px solid transparent',
              color: activeTab === 'colecoes' ? 'var(--primary)' : 'var(--text-secondary)',
              whiteSpace: 'nowrap'
            }}
          >
            <Layers size={15} />
            <span>3. Preço por Coleção</span>
            {countCustomCollections > 0 && (
              <span className="badge badge-primary" style={{ fontSize: '10px', padding: '1px 6px' }}>
                {countCustomCollections}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('produtos')}
            style={{
              padding: '12px 16px',
              fontSize: '13px',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: 'transparent',
              borderBottom: activeTab === 'produtos' ? '2px solid var(--primary)' : '2px solid transparent',
              color: activeTab === 'produtos' ? 'var(--primary)' : 'var(--text-secondary)',
              whiteSpace: 'nowrap'
            }}
          >
            <Sparkles size={15} />
            <span>4. Produtos Específicos</span>
            {countCustomProducts > 0 && (
              <span className="badge badge-primary" style={{ fontSize: '10px', padding: '1px 6px' }}>
                {countCustomProducts}
              </span>
            )}
          </button>
        </div>

        {/* Conteúdo com Scroll */}
        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: '20px 24px'
        }}>
          {/* ABA 1: GERAL & COMISSÕES */}
          {activeTab === 'geral' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Seleção da Origem */}
              <div style={{
                background: 'var(--bg-surface-elevated)',
                padding: '16px',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}>
                <label style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Calendar size={16} color="var(--primary)" /> Origem Vinculada à Regra *
                </label>
                
                {availableEvents.length === 0 && !rule ? (
                  <div style={{
                    padding: '12px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'rgba(234, 179, 8, 0.1)',
                    border: '1px solid rgba(234, 179, 8, 0.3)',
                    color: 'var(--warning)',
                    fontSize: '13px'
                  }}>
                    Todas as origens cadastradas já possuem regras de preço configuradas! Você pode editar as regras existentes na tela principal ou criar uma nova origem primeiro.
                  </div>
                ) : (
                  <select
                    value={eventoId}
                    onChange={(e) => setEventoId(e.target.value)}
                    disabled={Boolean(rule)} // Não permite trocar a origem de uma regra já criada
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-strong)',
                      background: 'var(--bg-surface)',
                      color: 'var(--text-primary)',
                      fontSize: '14px',
                      fontWeight: 600
                    }}
                  >
                    <option value="">Selecione a origem...</option>
                    {(rule ? events : availableEvents).map(ev => (
                      <option key={ev.id} value={ev.id}>
                        {ev.nome}
                      </option>
                    ))}
                  </select>
                )}
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  {rule 
                    ? "A origem vinculada não pode ser alterada após a criação da regra."
                    : "Cada origem pode ter apenas 1 regra ativa de preço que controlará os valores e comissões no PDV."}
                </span>
              </div>

              {/* Bloco de Comissão Padrão */}
              <div style={{
                background: 'var(--bg-surface-elevated)',
                padding: '18px',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <TrendingUp size={16} color="var(--primary)" /> Comissão Padrão das Vendas
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                      Percentual (%) ou valor fixo (R$) registrado como comissão por venda nesta origem
                    </div>
                  </div>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: 600 }}>
                    <input
                      type="checkbox"
                      checked={temComissao}
                      onChange={(e) => setTemComissao(e.target.checked)}
                      style={{ width: '16px', height: '16px', accentColor: 'var(--primary)' }}
                    />
                    <span>Ativar comissão</span>
                  </label>
                </div>

                {temComissao && (
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '12px',
                    background: 'var(--bg-surface)',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-subtle)',
                    flexWrap: 'wrap'
                  }}>
                    {/* Alternador de Tipo de Comissão */}
                    <div style={{
                      display: 'flex',
                      background: 'var(--bg-surface-elevated)',
                      padding: '3px',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border-strong)'
                    }}>
                      <button
                        type="button"
                        onClick={() => {
                          setComissaoTipo('pct');
                          setComissaoValor('');
                        }}
                        style={{
                          padding: '4px 10px',
                          fontSize: '12px',
                          fontWeight: 600,
                          borderRadius: '4px',
                          background: comissaoTipo === 'pct' ? 'var(--primary)' : 'transparent',
                          color: comissaoTipo === 'pct' ? '#fff' : 'var(--text-secondary)'
                        }}
                      >
                        Porcentagem (%)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setComissaoTipo('val');
                          setComissaoValor('');
                        }}
                        style={{
                          padding: '4px 10px',
                          fontSize: '12px',
                          fontWeight: 600,
                          borderRadius: '4px',
                          background: comissaoTipo === 'val' ? 'var(--primary)' : 'transparent',
                          color: comissaoTipo === 'val' ? '#fff' : 'var(--text-secondary)'
                        }}
                      >
                        Valor Fixo (R$)
                      </button>
                    </div>

                    {/* Input do Valor da Comissão */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flex: 1, minWidth: '160px' }}>
                      <input
                        type={comissaoTipo === 'val' ? 'text' : 'number'}
                        step="0.1"
                        min="0"
                        placeholder={comissaoTipo === 'val' ? 'Ex: R$ 5,00' : 'Ex: 10%'}
                        value={comissaoValor}
                        onChange={(e) => {
                          if (comissaoTipo === 'val') {
                            handleMaskInput(e.target.value, setComissaoValor);
                          } else {
                            setComissaoValor(e.target.value);
                          }
                        }}
                        style={{
                          padding: '8px 12px',
                          fontSize: '14px',
                          fontWeight: 600,
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid var(--border-strong)',
                          background: 'var(--bg-surface-elevated)',
                          color: 'var(--text-primary)',
                          width: '100%'
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Bloco de Desconto Padrão da Origem */}
              <div style={{
                background: 'var(--bg-surface-elevated)',
                padding: '18px',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Percent size={16} color="var(--primary)" /> Desconto Padrão no PDV
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                      Desconto sugerido ou pré-carregado no carrinho em todas as vendas desta origem
                    </div>
                  </div>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: 600 }}>
                    <input
                      type="checkbox"
                      checked={temDesconto}
                      onChange={(e) => setTemDesconto(e.target.checked)}
                      style={{ width: '16px', height: '16px', accentColor: 'var(--primary)' }}
                    />
                    <span>Ativar desconto</span>
                  </label>
                </div>

                {temDesconto && (
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '12px',
                    background: 'var(--bg-surface)',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-subtle)',
                    flexWrap: 'wrap'
                  }}>
                    {/* Alternador de Tipo de Desconto */}
                    <div style={{
                      display: 'flex',
                      background: 'var(--bg-surface-elevated)',
                      padding: '3px',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border-strong)'
                    }}>
                      <button
                        type="button"
                        onClick={() => {
                          setDescontoTipo('pct');
                          setDescontoValor('');
                        }}
                        style={{
                          padding: '4px 10px',
                          fontSize: '12px',
                          fontWeight: 600,
                          borderRadius: '4px',
                          background: descontoTipo === 'pct' ? 'var(--primary)' : 'transparent',
                          color: descontoTipo === 'pct' ? '#fff' : 'var(--text-secondary)'
                        }}
                      >
                        Porcentagem (%)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDescontoTipo('val');
                          setDescontoValor('');
                        }}
                        style={{
                          padding: '4px 10px',
                          fontSize: '12px',
                          fontWeight: 600,
                          borderRadius: '4px',
                          background: descontoTipo === 'val' ? 'var(--primary)' : 'transparent',
                          color: descontoTipo === 'val' ? '#fff' : 'var(--text-secondary)'
                        }}
                      >
                        Valor Fixo (R$)
                      </button>
                    </div>

                    {/* Input do Valor do Desconto */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flex: 1, minWidth: '160px' }}>
                      <input
                        type={descontoTipo === 'val' ? 'text' : 'number'}
                        step="0.1"
                        min="0"
                        placeholder={descontoTipo === 'val' ? 'Ex: R$ 5,00' : 'Ex: 10%'}
                        value={descontoValor}
                        onChange={(e) => {
                          if (descontoTipo === 'val') {
                            handleMaskInput(e.target.value, setDescontoValor);
                          } else {
                            setDescontoValor(e.target.value);
                          }
                        }}
                        style={{
                          padding: '8px 12px',
                          fontSize: '14px',
                          fontWeight: 600,
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid var(--border-strong)',
                          background: 'var(--bg-surface-elevated)',
                          color: 'var(--text-primary)',
                          width: '100%'
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ABA 2: PREÇOS POR CATEGORIA */}
          {activeTab === 'categorias' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{
                padding: '12px 16px',
                borderRadius: 'var(--radius-md)',
                background: 'rgba(217, 70, 239, 0.08)',
                border: '1px solid rgba(217, 70, 239, 0.25)',
                fontSize: '13px',
                color: 'var(--text-secondary)',
                lineHeight: '1.4'
              }}>
                <strong>Preço Padrão por Categoria:</strong> Define um valor de venda fixo para todos os produtos daquela categoria na origem. Deixe em branco caso queira manter os preços padrão individuais dos produtos.
              </div>

              {sortedCategories.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                  Nenhuma categoria cadastrada ainda no sistema.
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '12px' }}>
                  {sortedCategories.map(cat => {
                    const currentVal = precosCategoria[cat.id] || '';
                    const hasValue = parseCurrency(currentVal) > 0;
                    const prodCount = productCountPerCategory[cat.id] || 0;

                    return (
                      <div
                        key={cat.id}
                        style={{
                          background: hasValue ? 'var(--primary-light)' : 'var(--bg-surface-elevated)',
                          border: hasValue ? '1px solid var(--primary)' : '1px solid var(--border-subtle)',
                          borderRadius: 'var(--radius-md)',
                          padding: '14px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '10px',
                          transition: 'all 0.2s ease'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary)' }}>
                            {cat.nome}
                          </span>
                          <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                            {prodCount} produto(s)
                          </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <input
                            type="text"
                            placeholder="Preço padrão (R$)"
                            value={currentVal}
                            onChange={(e) => {
                              handleMaskInput(e.target.value, (masked) => {
                                setPrecosCategoria(prev => ({
                                  ...prev,
                                  [cat.id]: masked
                                }));
                              });
                            }}
                            style={{
                              flex: 1,
                              padding: '6px 10px',
                              fontSize: '13px',
                              fontWeight: 600,
                              borderRadius: 'var(--radius-sm)',
                              border: '1px solid var(--border-strong)',
                              background: 'var(--bg-surface)',
                              color: 'var(--text-primary)'
                            }}
                          />
                          {hasValue && (
                            <button
                              type="button"
                              onClick={() => {
                                setPrecosCategoria(prev => {
                                  const updated = { ...prev };
                                  delete updated[cat.id];
                                  return updated;
                                });
                              }}
                              title="Remover preço da categoria"
                              style={{
                                background: 'transparent',
                                color: 'var(--danger)',
                                padding: '6px',
                                borderRadius: 'var(--radius-sm)'
                              }}
                            >
                              <X size={15} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ABA 3: PREÇOS POR COLEÇÃO */}
          {activeTab === 'colecoes' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{
                padding: '12px 16px',
                borderRadius: 'var(--radius-md)',
                background: 'rgba(217, 70, 239, 0.08)',
                border: '1px solid rgba(217, 70, 239, 0.25)',
                fontSize: '13px',
                color: 'var(--text-secondary)',
                lineHeight: '1.4'
              }}>
                <strong>Preço Padrão por Coleção:</strong> Sobrescreve o preço de todos os produtos vinculados àquela coleção para esta origem (prioridade maior que preço por categoria).
              </div>

              {sortedCollections.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                  Nenhuma coleção cadastrada ainda no sistema.
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '12px' }}>
                  {sortedCollections.map(col => {
                    const currentVal = precosColecao[col.id] || '';
                    const hasValue = parseCurrency(currentVal) > 0;
                    const prodCount = productCountPerCollection[col.id] || 0;

                    return (
                      <div
                        key={col.id}
                        style={{
                          background: hasValue ? 'var(--primary-light)' : 'var(--bg-surface-elevated)',
                          border: hasValue ? '1px solid var(--primary)' : '1px solid var(--border-subtle)',
                          borderRadius: 'var(--radius-md)',
                          padding: '14px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '10px',
                          transition: 'all 0.2s ease'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary)' }}>
                            {col.nome}
                          </span>
                          <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                            {prodCount} produto(s)
                          </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <input
                            type="text"
                            placeholder="Preço padrão (R$)"
                            value={currentVal}
                            onChange={(e) => {
                              handleMaskInput(e.target.value, (masked) => {
                                setPrecosColecao(prev => ({
                                  ...prev,
                                  [col.id]: masked
                                }));
                              });
                            }}
                            style={{
                              flex: 1,
                              padding: '6px 10px',
                              fontSize: '13px',
                              fontWeight: 600,
                              borderRadius: 'var(--radius-sm)',
                              border: '1px solid var(--border-strong)',
                              background: 'var(--bg-surface)',
                              color: 'var(--text-primary)'
                            }}
                          />
                          {hasValue && (
                            <button
                              type="button"
                              onClick={() => {
                                setPrecosColecao(prev => {
                                  const updated = { ...prev };
                                  delete updated[col.id];
                                  return updated;
                                });
                              }}
                              title="Remover preço da coleção"
                              style={{
                                background: 'transparent',
                                color: 'var(--danger)',
                                padding: '6px',
                                borderRadius: 'var(--radius-sm)'
                              }}
                            >
                              <X size={15} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ABA 4: PREÇOS ESPECÍFICOS POR PRODUTO */}
          {activeTab === 'produtos' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{
                padding: '12px 16px',
                borderRadius: 'var(--radius-md)',
                background: 'rgba(217, 70, 239, 0.08)',
                border: '1px solid rgba(217, 70, 239, 0.25)',
                fontSize: '13px',
                color: 'var(--text-secondary)',
                lineHeight: '1.4'
              }}>
                <strong>Preços Específicos por Produto:</strong> Tem prioridade máxima e substitui qualquer regra de categoria ou coleção para aquele produto específico.
              </div>

              {/* Filtros e Busca */}
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                <div style={{ position: 'relative', flex: 1, minWidth: '200px' }}>
                  <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="text"
                    placeholder="Buscar produto por nome..."
                    value={prodSearch}
                    onChange={(e) => setProdSearch(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '6px 10px 6px 30px',
                      fontSize: '13px',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border-subtle)',
                      background: 'var(--bg-surface-elevated)',
                      color: 'var(--text-primary)'
                    }}
                  />
                </div>

                <select
                  value={prodCatFilter}
                  onChange={(e) => setProdCatFilter(e.target.value)}
                  style={{
                    padding: '6px 10px',
                    fontSize: '12px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--bg-surface-elevated)',
                    color: 'var(--text-primary)'
                  }}
                >
                  <option value="">Todas Categorias</option>
                  {sortedCategories.map(c => (
                    <option key={c.id} value={c.id}>{c.nome}</option>
                  ))}
                </select>

                <select
                  value={prodColFilter}
                  onChange={(e) => setProdColFilter(e.target.value)}
                  style={{
                    padding: '6px 10px',
                    fontSize: '12px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--bg-surface-elevated)',
                    color: 'var(--text-primary)'
                  }}
                >
                  <option value="">Todas Coleções</option>
                  {sortedCollections.map(c => (
                    <option key={c.id} value={c.id}>{c.nome}</option>
                  ))}
                </select>

                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={onlyCustomizedProds}
                    onChange={(e) => setOnlyCustomizedProds(e.target.checked)}
                    style={{ accentColor: 'var(--primary)' }}
                  />
                  <span>Apenas personalizados ({countCustomProducts})</span>
                </label>
              </div>

              {/* Lista de Produtos */}
              <div style={{
                maxHeight: '360px',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                paddingRight: '4px'
              }}>
                {filteredProducts.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)', fontSize: '13px' }}>
                    Nenhum produto encontrado com os filtros selecionados.
                  </div>
                ) : (
                  filteredProducts.map(p => {
                    const customVal = precosProduto[p.id] || '';
                    const customNum = parseCurrency(customVal);
                    const hasCustom = customNum > 0;
                    const originalPrice = p.preco || 0;
                    const diff = hasCustom ? customNum - originalPrice : 0;

                    const catName = categories.find(c => c.id === p.categoriaId)?.nome || '';
                    const colName = collections.find(c => c.id === p.colecaoId)?.nome || '';

                    return (
                      <div
                        key={p.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '10px 14px',
                          borderRadius: 'var(--radius-md)',
                          background: hasCustom ? 'var(--primary-light)' : 'var(--bg-surface-elevated)',
                          border: hasCustom ? '1px solid var(--primary)' : '1px solid var(--border-subtle)',
                          gap: '12px',
                          flexWrap: 'wrap'
                        }}
                      >
                        <div style={{ minWidth: '180px', flex: 1 }}>
                          <div style={{ fontWeight: 600, fontSize: '14px', color: 'var(--text-primary)' }}>
                            {p.nome}
                          </div>
                          <div style={{ display: 'flex', gap: '6px', alignItems: 'center', marginTop: '2px', fontSize: '11px', color: 'var(--text-muted)' }}>
                            {catName && <span>{catName}</span>}
                            {catName && colName && <span>•</span>}
                            {colName && <span style={{ color: '#a855f7' }}>{colName}</span>}
                          </div>
                        </div>

                        {/* Preço Original */}
                        <div style={{ textAlign: 'right', minWidth: '90px' }}>
                          <span style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'block' }}>ORIGINAL</span>
                          <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                            R$ {originalPrice.toFixed(2).replace('.', ',')}
                          </span>
                        </div>

                        {/* Input do Novo Preço */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div style={{ width: '120px' }}>
                            <input
                              type="text"
                              placeholder="Preço na origem"
                              value={customVal}
                              onChange={(e) => {
                                handleMaskInput(e.target.value, (masked) => {
                                  setPrecosProduto(prev => ({
                                    ...prev,
                                    [p.id]: masked
                                  }));
                                });
                              }}
                              style={{
                                width: '100%',
                                padding: '6px 10px',
                                fontSize: '13px',
                                fontWeight: 700,
                                borderRadius: 'var(--radius-sm)',
                                border: '1px solid var(--border-strong)',
                                background: 'var(--bg-surface)',
                                color: hasCustom ? 'var(--primary)' : 'var(--text-primary)',
                                textAlign: 'right'
                              }}
                            />
                          </div>

                          {/* Indicador de Diferença */}
                          {hasCustom && (
                            <span 
                              style={{
                                fontSize: '11px',
                                fontWeight: 700,
                                padding: '2px 6px',
                                borderRadius: '4px',
                                minWidth: '55px',
                                textAlign: 'center',
                                background: diff > 0 ? 'rgba(34, 197, 94, 0.15)' : diff < 0 ? 'rgba(239, 68, 68, 0.15)' : 'rgba(148, 163, 184, 0.15)',
                                color: diff > 0 ? '#16a34a' : diff < 0 ? '#ef4444' : 'var(--text-muted)'
                              }}
                            >
                              {diff > 0 ? `+R$ ${diff.toFixed(2).replace('.', ',')}` : diff < 0 ? `-R$ ${Math.abs(diff).toFixed(2).replace('.', ',')}` : 'Igual'}
                            </span>
                          )}

                          {hasCustom && (
                            <button
                              type="button"
                              onClick={() => {
                                setPrecosProduto(prev => {
                                  const updated = { ...prev };
                                  delete updated[p.id];
                                  return updated;
                                });
                              }}
                              title="Limpar preço específico deste produto"
                              style={{
                                background: 'transparent',
                                color: 'var(--danger)',
                                padding: '4px'
                              }}
                            >
                              <X size={15} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* Rodapé com Resumo e Ações */}
        <div style={{
          padding: '16px 24px',
          borderTop: '1px solid var(--border-subtle)',
          background: 'var(--bg-surface-elevated)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px'
        }}>
          {/* Badges de Resumo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
            <span>Regras configuradas:</span>
            {temComissao && (
              <span className="badge badge-success">
                Comissão: {comissaoValor || '0'} {comissaoTipo === 'pct' ? '%' : ''}
              </span>
            )}
            {temDesconto && (
              <span className="badge badge-warning">
                Desconto: {descontoValor || '0'} {descontoTipo === 'pct' ? '%' : ''}
              </span>
            )}
            {countCustomCategories > 0 && (
              <span className="badge badge-primary">{countCustomCategories} Categoria(s)</span>
            )}
            {countCustomCollections > 0 && (
              <span className="badge badge-primary">{countCustomCollections} Coleção(ões)</span>
            )}
            {countCustomProducts > 0 && (
              <span className="badge badge-primary">{countCustomProducts} Produto(s)</span>
            )}
            {!temComissao && !temDesconto && countCustomCategories === 0 && countCustomCollections === 0 && countCustomProducts === 0 && (
              <span style={{ color: 'var(--text-muted)' }}>Nenhuma alteração definida ainda.</span>
            )}
          </div>

          {/* Botões de Ação */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              style={{
                padding: '8px 16px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-strong)',
                color: 'var(--text-secondary)',
                fontWeight: 600,
                fontSize: '13px'
              }}
            >
              Cancelar
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={isSubmitting || (!rule && availableEvents.length === 0)}
              style={{
                padding: '8px 20px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--primary)',
                color: '#fff',
                fontWeight: 700,
                fontSize: '13px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: 'var(--shadow-md)',
                opacity: (isSubmitting || (!rule && availableEvents.length === 0)) ? 0.6 : 1
              }}
            >
              <Check size={16} />
              <span>{isSubmitting ? 'Salvando...' : (rule ? 'Salvar Alterações' : 'Criar Regra')}</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
