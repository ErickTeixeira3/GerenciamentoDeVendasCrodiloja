import React, { useState, useMemo } from 'react';
import { 
  Receipt, 
  Trash2, 
  Calendar, 
  Filter,
  Edit2,
  Tag,
  Layers,
  RotateCcw
} from 'lucide-react';
import { deleteSale, editarVenda, mensagemParaTela } from '../../services/firestoreService';
import { toast } from '@plataforma/ui/avisos/toast';
import { confirmDialog } from '@plataforma/ui/confirmacao/confirmar';
import { EditarVendaModal } from '@modulos/vendas/publico/ui/historico';
import { MultiSelect } from '@plataforma/ui/componentes/MultiSelect';
import { dataDoInstante, formatarMomentoDaVenda, periodoAteHoje } from '@plataforma/dominio/datas';
import { filtrarVendasV1 } from '@modulos/vendas/publico/dominio';

// Período padrão do filtro: os últimos 90 dias (VENHIS-02)
const getDefaultDates = () => {
  const { inicio, fim } = periodoAteHoje(new Date(), 90);
  return { start: inicio, end: fim };
};

export default function VendasList({ 
  sales = [], 
  events = [], 
  currentEventId, 
  products = [], 
  categories = [], 
  collections = [],
  priceRules = []
}) {
  const [filterEventId, setFilterEventId] = useState(currentEventId || 'ALL');
  const [startDate, setStartDate] = useState(() => getDefaultDates().start);
  const [endDate, setEndDate] = useState(() => getDefaultDates().end);
  const [selectedCategoryFilters, setSelectedCategoryFilters] = useState([]);
  const [selectedCollectionFilters, setSelectedCollectionFilters] = useState([]);
  const [editingSale, setEditingSale] = useState(null);

  // Origens ordenadas alfabeticamente
  const sortedEvents = useMemo(() => {
    return [...events].sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR', { sensitivity: 'base' }));
  }, [events]);

  // Categorias e Coleções ordenadas para as opções do MultiSelect
  const sortedCategories = useMemo(() => {
    return [...categories].sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR', { sensitivity: 'base' }));
  }, [categories]);

  const sortedCollections = useMemo(() => {
    return [...collections].sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR', { sensitivity: 'base' }));
  }, [collections]);

  const categorySelectOptions = useMemo(() => [
    ...sortedCategories.map(c => ({ id: c.id, label: c.nome })),
    { id: '__sem_categoria__', label: 'Sem categoria' }
  ], [sortedCategories]);

  const collectionSelectOptions = useMemo(() => [
    ...sortedCollections.map(c => ({ id: c.id, label: c.nome })),
    { id: '__sem_colecao__', label: 'Sem coleção' }
  ], [sortedCollections]);

  // Mapa rápido de produtos para recuperar categoria e coleção dos itens
  const productsMap = useMemo(() => {
    const map = new Map();
    products.forEach(p => map.set(p.id, p));
    return map;
  }, [products]);

  // Filtragem por origem, intervalo de datas, categorias e coleções selecionadas
  // (domínio, F2-T08: a categoria e a coleção atuais do produto valem antes das gravadas na venda, M11)
  const filteredSales = useMemo(() => {
    return filtrarVendasV1(
      sales,
      {
        origemId: filterEventId,
        inicio: startDate,
        fim: endDate,
        categorias: selectedCategoryFilters,
        colecoes: selectedCollectionFilters
      },
      productsMap
    );
  }, [sales, filterEventId, startDate, endDate, selectedCategoryFilters, selectedCollectionFilters, productsMap]);

  // Totais do Período e Filtros Selecionados
  const totalRevenue = useMemo(() => {
    return filteredSales.reduce((acc, s) => acc + (s.valorTotal || 0), 0);
  }, [filteredSales]);

  // Mapa rápido de regras de preço por origem/evento
  const priceRulesByEventId = useMemo(() => {
    const map = new Map();
    priceRules.forEach(r => {
      const eId = r.origemId || r.eventoId;
      if (eId && r.ativo !== false) {
        map.set(eId, r);
      }
    });
    return map;
  }, [priceRules]);

  // Função helper para verificar se um item possui alteração de preço proveniente de regra de preço da ORIGEM
  const getItemOriginRulePriceDifference = (it, sale) => {
    const prod = productsMap.get(it.produtoId);
    const baseTablePrice = it.precoOriginal !== undefined && it.precoOriginal !== null && !isNaN(Number(it.precoOriginal))
      ? Number(it.precoOriginal)
      : (prod?.preco !== undefined ? Number(prod.preco) : Number(it.precoUnitario) || 0);

    const unitPrice = Number(it.precoUnitario) || 0;
    const qty = Number(it.quantidade) || 1;

    // Se origemPreco gravada explicita que é de regra de origem
    const explicitOriginRule = it.origemPreco && (
      it.origemPreco === 'REGRA_ORIGEM_PRODUTO' ||
      it.origemPreco === 'REGRA_ORIGEM_COLECAO' ||
      it.origemPreco === 'REGRA_ORIGEM_CATEGORIA' ||
      it.origemPreco.startsWith('REGRA_ORIGEM')
    );

    if (explicitOriginRule) {
      if (baseTablePrice !== unitPrice) {
        return {
          hasOriginRuleDiff: true,
          originalUnitPrice: baseTablePrice,
          originalSubtotal: baseTablePrice * qty,
          actualSubtotal: unitPrice * qty
        };
      }
    }

    // Se a venda tem regraPrecoId ou está associada a uma origem com regra ativa
    const saleEventId = sale?.origemId || sale?.eventoId;
    const rule = (sale?.regraPrecoId ? priceRules.find(r => r.id === sale.regraPrecoId) : null) || priceRulesByEventId.get(saleEventId);

    if (rule && rule.ativo !== false && prod) {
      // Verifica se o preço praticado veio de regra da categoria, coleção ou produto na regra de origem
      const catId = prod.categoriaId || it.categoriaId;
      const colId = prod.colecaoId || it.colecaoId;
      const ruleProdPrice = rule.precosPorProduto?.[it.produtoId];
      const ruleColPrice = colId ? rule.precosPorColecao?.[colId] : undefined;
      const ruleCatPrice = catId ? rule.precosPorCategoria?.[catId] : undefined;

      const hasRuleConfig = (ruleProdPrice !== undefined && Number(ruleProdPrice) >= 0) ||
                            (ruleColPrice !== undefined && Number(ruleColPrice) >= 0) ||
                            (ruleCatPrice !== undefined && Number(ruleCatPrice) >= 0);

      if (hasRuleConfig && baseTablePrice !== unitPrice) {
        return {
          hasOriginRuleDiff: true,
          originalUnitPrice: baseTablePrice,
          originalSubtotal: baseTablePrice * qty,
          actualSubtotal: unitPrice * qty
        };
      }
    }

    return {
      hasOriginRuleDiff: false,
      originalUnitPrice: unitPrice,
      originalSubtotal: unitPrice * qty,
      actualSubtotal: unitPrice * qty
    };
  };

  // Função helper para calcular a diferença total de preço por regra da origem na venda
  const getSaleOriginRuleDifference = (sale) => {
    let originalItemsTotal = 0;
    let actualItemsTotal = 0;
    let hasAnyOriginRuleDiff = false;

    (sale.itens || []).forEach((it) => {
      const diff = getItemOriginRulePriceDifference(it, sale);
      originalItemsTotal += diff.originalSubtotal;
      actualItemsTotal += diff.actualSubtotal;
      if (diff.hasOriginRuleDiff) {
        hasAnyOriginRuleDiff = true;
      }
    });

    // Se houve alteração de preço por regra de origem nos itens, o valor de venda sem a regra seria:
    // valorTotal + (originalItemsTotal - actualItemsTotal)
    const priceDiff = originalItemsTotal - actualItemsTotal;
    const totalWithoutOriginRule = (sale.valorTotal || 0) + priceDiff;

    return {
      hasOriginRuleDiff: hasAnyOriginRuleDiff && totalWithoutOriginRule !== (sale.valorTotal || 0),
      totalWithoutOriginRule: Math.max(0, totalWithoutOriginRule)
    };
  };

  // Total de faturamento original (caso não existissem regras de preço da ORIGEM ativas)
  const totalOriginalRevenue = useMemo(() => {
    return filteredSales.reduce((acc, sale) => {
      const originRuleDiff = getSaleOriginRuleDifference(sale);
      return acc + (originRuleDiff.hasOriginRuleDiff ? originRuleDiff.totalWithoutOriginRule : (sale.valorTotal || 0));
    }, 0);
  }, [filteredSales, productsMap, priceRules, priceRulesByEventId]);

  // Ticket Médio
  const averageTicket = useMemo(() => {
    if (filteredSales.length === 0) return 0;
    return totalRevenue / filteredSales.length;
  }, [filteredSales, totalRevenue]);

  const totalItemsSold = useMemo(() => {
    return filteredSales.reduce((acc, s) => {
      const itemsCount = (s.itens || []).reduce((sum, item) => sum + (item.quantidade || 0), 0);
      return acc + itemsCount;
    }, 0);
  }, [filteredSales]);

  const totalProfitEstimate = useMemo(() => {
    return filteredSales.reduce((acc, s) => {
      const saleCost = (s.itens || []).reduce((sum, item) => {
        return sum + ((item.precoCusto || 0) * (item.quantidade || 0));
      }, 0);
      const taxa = Number(s.taxaPagamento || 0);
      return acc + ((s.valorTotal || 0) - saleCost - taxa);
    }, 0);
  }, [filteredSales]);

  const [cancelandoId, setCancelandoId] = useState(null); // M1 (F1-T06): trava o botão "Cancelar" durante o cancelamento
  const handleDelete = async (sale) => {
    const itemsCount = (sale.itens || []).reduce((sum, item) => sum + (item.quantidade || 0), 0);
    const confirmed = await confirmDialog({
      title: "Cancelar Venda",
      message: `Tem certeza que deseja cancelar esta venda de R$ ${(sale.valorTotal || 0).toFixed(2).replace('.', ',')}? O estoque de ${itemsCount} unidade(s) vendida(s) será estornado automaticamente.`,
      confirmText: "Sim, cancelar e estornar",
      cancelText: "Não, manter venda",
      danger: true
    });
    if (!confirmed) return;
    setCancelandoId(sale.id);
    try {
      await deleteSale(sale);
      toast.success("Venda cancelada e estoque estornado com sucesso!");
    } catch (err) {
      toast.error("Erro ao cancelar venda: " + mensagemParaTela(err));
    } finally {
      setCancelandoId(null);
    }
  };

  const formatDateTime = (timestamp) => formatarMomentoDaVenda(dataDoInstante(timestamp), new Date());

  return (
    <div style={{
      flex: 1,
      overflowY: 'auto',
      padding: '20px',
      maxWidth: '1000px',
      margin: '0 auto',
      width: '100%'
    }}>
      {/* Topo com Título e Botão de Limpar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px',
        marginBottom: '14px'
      }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
            Histórico de Vendas
          </h1>
        </div>

        {(filterEventId !== 'ALL' || selectedCategoryFilters.length > 0 || selectedCollectionFilters.length > 0) && (
          <button
            type="button"
            onClick={() => {
              setFilterEventId('ALL');
              setSelectedCategoryFilters([]);
              setSelectedCollectionFilters([]);
            }}
            style={{
              background: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-strong)',
              color: 'var(--text-primary)',
              padding: '6px 12px',
              borderRadius: 'var(--radius-sm)',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}
          >
            <RotateCcw size={13} /> Limpar filtros
          </button>
        )}
      </div>

      {/* Barra de Filtros: Origens, Categorias, Coleções e Período */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '10px',
        background: 'var(--bg-surface)',
        padding: '12px 16px',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--border-subtle)',
        marginBottom: '20px',
        flexWrap: 'wrap'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', flex: 1 }}>
          {/* Filtro de Origem */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Filter size={15} color="var(--text-muted)" />
            <select
              value={filterEventId}
              onChange={(e) => setFilterEventId(e.target.value)}
              style={{
                padding: '7px 12px',
                borderRadius: 'var(--radius-md)',
                fontSize: '13px',
                fontWeight: 600,
                background: 'var(--bg-surface-elevated)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-strong)',
                cursor: 'pointer',
                outline: 'none'
              }}
            >
              <option value="ALL">Todas as Origens</option>
              {sortedEvents.map((ev) => (
                <option key={ev.id} value={ev.id} style={{ background: 'var(--bg-surface)', color: 'var(--text-primary)' }}>
                  {ev.nome}
                </option>
              ))}
            </select>
          </div>

          {/* Filtro de Categorias (múltipla seleção) */}
          <MultiSelect
            icone={Tag}
            corDoIcone="var(--primary)"
            placeholder="Todas as categorias"
            rotuloDeTodos="Todas as categorias"
            singular="categoria"
            plural="categorias"
            opcoes={categorySelectOptions}
            selecionados={selectedCategoryFilters}
            aoMudar={setSelectedCategoryFilters}
            larguraMinima="175px"
            corDeDestaque="var(--primary)"
          />

          {/* Filtro de Coleções (múltipla seleção) */}
          <MultiSelect
            icone={Layers}
            corDoIcone="var(--cor-colecao)"
            placeholder="Todas as coleções"
            rotuloDeTodos="Todas as coleções"
            singular="coleção"
            plural="coleções"
            opcoes={collectionSelectOptions}
            selecionados={selectedCollectionFilters}
            aoMudar={setSelectedCollectionFilters}
            larguraMinima="175px"
            corDeDestaque="var(--cor-colecao)"
          />
        </div>

        {/* Filtro de Período (Data) */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          background: 'var(--bg-surface-elevated)',
          padding: '3px 8px',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-strong)'
        }}>
          <Calendar size={15} color="var(--text-muted)" />
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            style={{
              border: 'none',
              background: 'transparent',
              padding: '5px 2px',
              fontSize: '12px',
              fontWeight: 600,
              color: 'var(--text-primary)',
              outline: 'none'
            }}
          />
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>-</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            style={{
              border: 'none',
              background: 'transparent',
              padding: '5px 2px',
              fontSize: '12px',
              fontWeight: 600,
              color: 'var(--text-primary)',
              outline: 'none'
            }}
          />
        </div>
      </div>

      {/* Cards de Métricas da Origem / Período */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
        gap: '12px',
        marginBottom: '24px'
      }}>
        {/* Faturamento Total */}
        <div style={{
          background: 'var(--bg-surface)',
          padding: '16px',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-subtle)'
        }}>
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '4px' }}>
            FATURAMENTO TOTAL
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--primary)', display: 'flex', alignItems: 'baseline', gap: '6px', flexWrap: 'wrap' }}>
            <span>R$ {totalRevenue.toFixed(2).replace('.', ',')}</span>
            {totalOriginalRevenue > totalRevenue && (
              <span style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-muted)' }}>
                ({totalOriginalRevenue.toFixed(2).replace('.', ',')})
              </span>
            )}
          </div>
        </div>

        {/* Ticket Médio */}
        <div style={{
          background: 'var(--bg-surface)',
          padding: '16px',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-subtle)'
        }}>
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '4px' }}>
            TICKET MÉDIO
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#10b981' }}>
            R$ {averageTicket.toFixed(2).replace('.', ',')}
          </div>
        </div>

        {/* Qtd. de Vendas */}
        <div style={{
          background: 'var(--bg-surface)',
          padding: '16px',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-subtle)'
        }}>
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '4px' }}>
            QTD. DE VENDAS
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-primary)' }}>
            {filteredSales.length} {filteredSales.length === 1 ? 'pedido' : 'pedidos'}
          </div>
        </div>

        {/* Itens Vendidos */}
        <div style={{
          background: 'var(--bg-surface)',
          padding: '16px',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-subtle)'
        }}>
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '4px' }}>
            ITENS VENDIDOS
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--accent)' }}>
            {totalItemsSold} un.
          </div>
        </div>

        {/* Lucro Bruto Estimado */}
        <div style={{
          background: 'var(--bg-surface)',
          padding: '16px',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-subtle)'
        }}>
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '4px' }}>
            LUCRO BRUTO ESTIMADO
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#38bdf8' }}>
            R$ {totalProfitEstimate.toFixed(2).replace('.', ',')}
          </div>
        </div>
      </div>

      {/* Lista de Vendas */}
      {filteredSales.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '60px 20px',
          background: 'var(--bg-surface)',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border-subtle)'
        }}>
          <Receipt size={48} strokeWidth={1.2} style={{ color: 'var(--text-muted)', marginBottom: '12px' }} />
          <h3 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)' }}>
            {sales.length === 0 ? 'Nenhuma venda registrada ainda' : 'Nenhuma venda encontrada com os filtros selecionados'}
          </h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '4px' }}>
            {sales.length === 0 
              ? 'Faça sua primeira venda na aba PDV para ver os pedidos aqui!' 
              : 'Tente alterar o período, origem, categorias ou coleções selecionadas.'}
          </p>
          {sales.length > 0 && (filterEventId !== 'ALL' || selectedCategoryFilters.length > 0 || selectedCollectionFilters.length > 0) && (
            <button
              type="button"
              onClick={() => {
                setFilterEventId('ALL');
                setSelectedCategoryFilters([]);
                setSelectedCollectionFilters([]);
              }}
              style={{
                marginTop: '12px',
                padding: '8px 16px',
                borderRadius: 'var(--radius-full)',
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-strong)',
                color: 'var(--text-primary)',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Limpar filtros
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {filteredSales.map((sale) => (
            <div
              key={sale.id}
              style={{
                background: 'var(--bg-surface)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-subtle)',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px'
              }}
            >
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '8px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontWeight: 800, fontSize: '15px', color: 'var(--text-primary)' }}>
                    {formatDateTime(sale.criadoEm)}
                  </span>
                  <span className="badge badge-primary">
                    {sale.formaPagamento?.toUpperCase() || 'PAGAMENTO'}
                  </span>
                  {Number(sale.taxaPagamento || 0) > 0 && (
                    <span className="badge" style={{ fontSize: '11px', color: '#d97706', background: 'rgba(217, 119, 6, 0.12)' }}>
                      Taxa: R$ {Number(sale.taxaPagamento).toFixed(2).replace('.', ',')}
                    </span>
                  )}
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    • {sale.origemNome || sale.eventoNome || 'Origem'}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {(() => {
                    const originRuleDiff = getSaleOriginRuleDifference(sale);
                    const hasOriginRuleDiff = originRuleDiff.hasOriginRuleDiff;
                    const saleWithoutRule = originRuleDiff.totalWithoutOriginRule;

                    return (
                      <>
                        {hasOriginRuleDiff && (
                          <span style={{
                            textDecoration: 'line-through',
                            color: 'var(--text-muted)',
                            fontSize: '14px',
                            fontWeight: 600,
                            marginRight: '2px'
                          }}>
                            R$ {saleWithoutRule.toFixed(2).replace('.', ',')}
                          </span>
                        )}
                        <span style={{ fontSize: '18px', fontWeight: 800, color: 'var(--primary)', marginRight: '4px' }}>
                          R$ {(sale.valorTotal || 0).toFixed(2).replace('.', ',')}
                        </span>
                      </>
                    );
                  })()}

                  <button
                    onClick={() => setEditingSale(sale)}
                    title="Editar venda"
                    style={{
                      background: 'var(--primary-light)',
                      color: 'var(--primary)',
                      border: 'none',
                      padding: '6px 10px',
                      borderRadius: 'var(--radius-sm)',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      fontSize: '12px',
                      fontWeight: 700
                    }}
                  >
                    <Edit2 size={14} />
                    <span>Editar</span>
                  </button>

                  <button
                    onClick={() => handleDelete(sale)}
                    disabled={cancelandoId === sale.id}
                    title="Cancelar venda e estornar estoque"
                    style={{
                      background: 'var(--danger-light)',
                      color: 'var(--danger)',
                      border: 'none', padding: '6px 10px',
                      borderRadius: 'var(--radius-sm)',
                      cursor: cancelandoId === sale.id ? 'not-allowed' : 'pointer', opacity: cancelandoId === sale.id ? 0.6 : 1,
                      display: 'inline-flex', alignItems: 'center', gap: '5px',
                      fontSize: '12px',
                      fontWeight: 700
                    }}
                  >
                    <Trash2 size={14} />
                    <span>Cancelar</span>
                  </button>
                </div>
              </div>

              {/* Itens da Venda */}
              <div style={{
                background: 'var(--bg-surface-elevated)',
                padding: '10px 14px',
                borderRadius: 'var(--radius-sm)',
                fontSize: '13px',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px'
              }}>
                {(sale.itens || []).map((it, idx) => {
                  const prod = productsMap.get(it.produtoId);
                  const catId = prod?.categoriaId || it.categoriaId;
                  const colId = prod?.colecaoId || it.colecaoId;
                  const catName = sortedCategories.find(c => c.id === catId)?.nome;
                  const colName = sortedCollections.find(c => c.id === colId)?.nome;
                  const itemDiff = getItemOriginRulePriceDifference(it, sale);
                  const hasOriginRuleDiff = itemDiff.hasOriginRuleDiff;

                  return (
                    <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>
                          <strong style={{ color: 'var(--text-primary)' }}>{it.quantidade}x</strong> {it.nome}
                        </span>
                        {catName && (
                          <span style={{ fontSize: '11px', background: 'rgba(56, 189, 248, 0.12)', color: 'var(--primary)', padding: '1px 6px', borderRadius: '4px', fontWeight: 600 }}>
                            {catName}
                          </span>
                        )}
                        {colName && (
                          <span style={{ fontSize: '11px', background: 'rgba(168, 85, 247, 0.12)', color: '#a855f7', padding: '1px 6px', borderRadius: '4px', fontWeight: 600 }}>
                            {colName}
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {hasOriginRuleDiff && (
                          <span style={{
                            textDecoration: 'line-through',
                            color: 'var(--text-muted)',
                            fontSize: '12px',
                            fontWeight: 600
                          }}>
                            R$ {itemDiff.originalSubtotal.toFixed(2).replace('.', ',')}
                          </span>
                        )}
                        <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                          R$ {(it.subtotal || 0).toFixed(2).replace('.', ',')}
                        </span>
                      </div>
                    </div>
                  );
                })}

                {sale.desconto > 0 && (
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    color: 'var(--danger)',
                    marginTop: '4px',
                    borderTop: '1px dashed var(--border-subtle)',
                    paddingTop: '4px'
                  }}>
                    <span>Desconto</span>
                    <span>- R$ {sale.desconto.toFixed(2).replace('.', ',')}</span>
                  </div>
                )}

                {Number(sale.taxaPagamento || 0) > 0 && (
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    color: 'var(--warning)',
                    marginTop: '4px',
                    borderTop: '1px dashed var(--border-subtle)',
                    paddingTop: '4px',
                    fontSize: '12px'
                  }}>
                    <span>Taxa ({sale.formaPagamento?.toUpperCase()})</span>
                    <span>- R$ {Number(sale.taxaPagamento).toFixed(2).replace('.', ',')}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal de Edição de Venda */}
      {editingSale && (
        <EditarVendaModal
          key={editingSale.id /* F5-T04.b: nasce da venda uma vez só (M12) */} venda={editingSale}
          origens={sortedEvents} produtos={products}
          editar={editarVenda}
          aoFechar={() => setEditingSale(null)}
        />
      )}
    </div>
  );
}
