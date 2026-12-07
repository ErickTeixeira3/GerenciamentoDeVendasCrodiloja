import React, { useState, useEffect, useMemo } from 'react';
import { 
  X, 
  Check, 
  Sparkles, 
  Tag, 
  Layers, 
  Package, 
  Percent, 
  DollarSign, 
  Search, 
  Layers as LayersIcon
} from 'lucide-react';
import { addPromotion, updatePromotion } from '../../services/firestoreService';
import { toast } from '../Common/ToastContainer';

export default function PromocaoModal({
  isOpen,
  onClose,
  promotion = null,
  categories = [],
  collections = [],
  products = [],
  events = []
}) {
  const [nome, setNome] = useState('');
  const [tipoAlvo, setTipoAlvo] = useState('categoria'); // 'categoria', 'colecao', 'produto', 'geral'
  const [alvoIds, setAlvoIds] = useState([]);
  const [quantidadeMinima, setQuantidadeMinima] = useState(3);
  const [modoAplicacao, setModoAplicacao] = useState('lote'); // 'lote' (a cada X) ou 'atingiu' (a partir de X)
  const [tipoDesconto, setTipoDesconto] = useState('val'); // 'val' (R$) ou 'pct' (%)
  const [valorDesconto, setValorDesconto] = useState('');
  const [todasOrigens, setTodasOrigens] = useState(true);
  const [origemIds, setOrigemIds] = useState([]);
  const [ativo, setAtivo] = useState(true);

  const [searchAlvo, setSearchAlvo] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    if (promotion) {
      setNome(promotion.nome || '');
      setTipoAlvo(promotion.tipoAlvo || 'categoria');
      setAlvoIds(Array.isArray(promotion.alvoIds) ? promotion.alvoIds : []);
      setQuantidadeMinima(promotion.quantidadeMinima || 3);
      setModoAplicacao(promotion.modoAplicacao || 'lote');
      setTipoDesconto(promotion.tipoDesconto || 'val');
      setValorDesconto(promotion.valorDesconto !== undefined ? String(promotion.valorDesconto) : '');
      const isAllEvents = !promotion.origemIds || promotion.origemIds.length === 0 || promotion.origemIds.includes('todas');
      setTodasOrigens(isAllEvents);
      setOrigemIds(Array.isArray(promotion.origemIds) ? promotion.origemIds.filter(id => id !== 'todas') : []);
      setAtivo(promotion.ativo !== false);
    } else {
      setNome('');
      setTipoAlvo('categoria');
      setAlvoIds([]);
      setQuantidadeMinima(3);
      setModoAplicacao('lote');
      setTipoDesconto('val');
      setValorDesconto('5');
      setTodasOrigens(true);
      setOrigemIds([]);
      setAtivo(true);
    }
    setSearchAlvo('');
  }, [isOpen, promotion]);

  // Lista de opções de alvos filtradas pela busca
  const filteredOptions = useMemo(() => {
    const term = searchAlvo.toLowerCase().trim();
    if (tipoAlvo === 'categoria') {
      return categories.filter(c => (c.nome || '').toLowerCase().includes(term));
    }
    if (tipoAlvo === 'colecao') {
      return collections.filter(c => (c.nome || '').toLowerCase().includes(term));
    }
    if (tipoAlvo === 'produto') {
      return products.filter(p => (p.nome || '').toLowerCase().includes(term));
    }
    return [];
  }, [tipoAlvo, categories, collections, products, searchAlvo]);

  const toggleAlvoId = (id) => {
    setAlvoIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllOptions = () => {
    setAlvoIds(filteredOptions.map(opt => opt.id));
  };

  const handleClearAllOptions = () => {
    setAlvoIds([]);
  };

  const toggleOrigemId = (id) => {
    setOrigemIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!nome.trim()) {
      toast.warning("Informe o nome da promoção!");
      return;
    }

    const minQty = parseInt(quantidadeMinima, 10);
    if (isNaN(minQty) || minQty <= 0) {
      toast.warning("Quantidade mínima deve ser de pelo menos 1 item!");
      return;
    }

    const numValDesc = parseFloat(String(valorDesconto).replace(',', '.'));
    if (isNaN(numValDesc) || numValDesc <= 0) {
      toast.warning("Informe um valor de desconto válido!");
      return;
    }

    if (tipoDesconto === 'pct' && numValDesc > 100) {
      toast.warning("O desconto percentual não pode ultrapassar 100%!");
      return;
    }

    if (tipoAlvo !== 'geral' && alvoIds.length === 0) {
      toast.warning("Selecione pelo menos um item/categoria/coleção alvo!");
      return;
    }

    if (!todasOrigens && origemIds.length === 0) {
      toast.warning("Selecione pelo menos uma origem ou marque 'Todas as origens'!");
      return;
    }

    try {
      setIsSubmitting(true);
      const payload = {
        nome: nome.trim(),
        tipoAlvo,
        alvoIds: tipoAlvo === 'geral' ? [] : alvoIds,
        quantidadeMinima: minQty,
        modoAplicacao,
        tipoDesconto,
        valorDesconto: numValDesc,
        origemIds: todasOrigens ? ['todas'] : origemIds,
        ativo
      };

      if (promotion?.id) {
        await updatePromotion(promotion.id, payload);
        toast.success("Promoção atualizada!");
      } else {
        await addPromotion(payload);
        toast.success("Promoção criada com sucesso!");
      }
      onClose();
    } catch (err) {
      console.error(err);
      toast.error("Erro ao salvar promoção: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0, 0, 0, 0.72)',
      backdropFilter: 'blur(4px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 100,
      padding: '16px'
    }}>
      <div style={{
        background: 'var(--bg-surface)',
        border: '1px solid var(--border-strong)',
        borderRadius: '20px',
        width: '100%',
        maxWidth: '560px',
        maxHeight: '90vh',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: 'var(--shadow-lg)',
        overflow: 'hidden'
      }} className="animate-slide-up">
        {/* Top Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '18px 24px',
          borderBottom: '1px solid var(--border-subtle)',
          background: 'var(--bg-surface-elevated)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              background: 'rgba(217, 70, 239, 0.12)',
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Sparkles size={20} />
            </div>
            <h2 style={{ fontSize: '18px', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
              {promotion ? 'Editar Promoção' : 'Nova Promoção'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'transparent',
              color: 'var(--text-muted)',
              borderRadius: 'var(--radius-full)',
              width: '32px',
              height: '32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} style={{ overflowY: 'auto', padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Nome */}
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Nome da Promoção
            </label>
            <input
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex: Combo 3 Bottons Grandes (-R$ 5)"
              required
              style={{ width: '100%' }}
            />
          </div>

          {/* Tipo de Alvo */}
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Aplicar em
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
              {[
                { id: 'categoria', label: 'Categorias', icon: Tag },
                { id: 'colecao', label: 'Coleções', icon: Layers },
                { id: 'produto', label: 'Produtos', icon: Package },
                { id: 'geral', label: 'Todo o Carrinho', icon: Sparkles }
              ].map(opt => {
                const Icon = opt.icon;
                const isSelected = tipoAlvo === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setTipoAlvo(opt.id);
                      setAlvoIds([]);
                    }}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '4px',
                      padding: '8px 4px',
                      borderRadius: 'var(--radius-md)',
                      background: isSelected ? 'var(--primary)' : 'var(--bg-surface-elevated)',
                      color: isSelected ? '#fff' : 'var(--text-secondary)',
                      border: isSelected ? '1px solid var(--primary)' : '1px solid var(--border-subtle)',
                      fontWeight: 700,
                      fontSize: '11px'
                    }}
                  >
                    <Icon size={15} />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Seleção de Alvos (quando não for geral) */}
          {tipoAlvo !== 'geral' && (
            <div style={{
              background: 'var(--bg-surface-elevated)',
              padding: '12px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>
                  Selecionados: {alvoIds.length}
                </span>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={handleSelectAllOptions}
                    style={{
                      background: 'transparent',
                      color: 'var(--primary)',
                      fontSize: '11px',
                      fontWeight: 700,
                      padding: '2px 6px'
                    }}
                  >
                    Marcar todos
                  </button>
                  <button
                    type="button"
                    onClick={handleClearAllOptions}
                    style={{
                      background: 'transparent',
                      color: 'var(--text-muted)',
                      fontSize: '11px',
                      fontWeight: 600,
                      padding: '2px 6px'
                    }}
                  >
                    Limpar
                  </button>
                </div>
              </div>

              {/* Busca de alvos */}
              <div style={{ position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  placeholder="Filtrar opções..."
                  value={searchAlvo}
                  onChange={(e) => setSearchAlvo(e.target.value)}
                  style={{
                    width: '100%',
                    paddingLeft: '32px',
                    paddingTop: '6px',
                    paddingBottom: '6px',
                    fontSize: '12px'
                  }}
                />
              </div>

              {/* Lista de checkboxes */}
              <div style={{
                maxHeight: '160px',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px'
              }}>
                {filteredOptions.length === 0 ? (
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center', padding: '10px' }}>
                    Nenhuma opção encontrada.
                  </div>
                ) : (
                  filteredOptions.map(opt => {
                    const isChecked = alvoIds.includes(opt.id);
                    return (
                      <label
                        key={opt.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '6px 8px',
                          borderRadius: 'var(--radius-sm)',
                          background: isChecked ? 'rgba(2, 132, 199, 0.08)' : 'transparent',
                          cursor: 'pointer',
                          fontSize: '13px'
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleAlvoId(opt.id)}
                          style={{ cursor: 'pointer' }}
                        />
                        <span style={{ color: isChecked ? 'var(--primary)' : 'var(--text-primary)', fontWeight: isChecked ? 600 : 400 }}>
                          {opt.nome}
                        </span>
                      </label>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Quantidade e Modo de Aplicação */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Quantidade
              </label>
              <input
                type="number"
                min="1"
                value={quantidadeMinima}
                onChange={(e) => setQuantidadeMinima(Math.max(1, parseInt(e.target.value, 10) || 1))}
                required
                style={{ width: '100%', fontWeight: 700 }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Regra
              </label>
              <select
                value={modoAplicacao}
                onChange={(e) => setModoAplicacao(e.target.value)}
                style={{ width: '100%', fontWeight: 600 }}
              >
                <option value="lote">A cada {quantidadeMinima} itens</option>
                <option value="atingiu">A partir de {quantidadeMinima} itens</option>
              </select>
            </div>
          </div>

          {/* Desconto */}
          <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: '10px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Tipo
              </label>
              <div style={{ display: 'flex', gap: '4px' }}>
                <button
                  type="button"
                  onClick={() => setTipoDesconto('val')}
                  style={{
                    flex: 1,
                    padding: '8px',
                    borderRadius: 'var(--radius-sm)',
                    fontWeight: 700,
                    fontSize: '12px',
                    background: tipoDesconto === 'val' ? 'var(--primary)' : 'var(--bg-surface-elevated)',
                    color: tipoDesconto === 'val' ? '#fff' : 'var(--text-secondary)',
                    border: '1px solid var(--border-subtle)'
                  }}
                >
                  R$
                </button>
                <button
                  type="button"
                  onClick={() => setTipoDesconto('pct')}
                  style={{
                    flex: 1,
                    padding: '8px',
                    borderRadius: 'var(--radius-sm)',
                    fontWeight: 700,
                    fontSize: '12px',
                    background: tipoDesconto === 'pct' ? 'var(--primary)' : 'var(--bg-surface-elevated)',
                    color: tipoDesconto === 'pct' ? '#fff' : 'var(--text-secondary)',
                    border: '1px solid var(--border-subtle)'
                  }}
                >
                  %
                </button>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Valor do Desconto
              </label>
              <input
                type="number"
                step="any"
                min="0.01"
                value={valorDesconto}
                onChange={(e) => setValorDesconto(e.target.value)}
                placeholder={tipoDesconto === 'val' ? '5,00' : '10'}
                required
                style={{ width: '100%', fontWeight: 700 }}
              />
            </div>
          </div>

          {/* Origens Aplicáveis */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
              <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                Origens
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', cursor: 'pointer', color: 'var(--text-primary)' }}>
                <input
                  type="checkbox"
                  checked={todasOrigens}
                  onChange={(e) => setTodasOrigens(e.target.checked)}
                />
                Todas as origens
              </label>
            </div>

            {!todasOrigens && (
              <div style={{
                maxHeight: '120px',
                overflowY: 'auto',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-sm)',
                padding: '8px',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
                background: 'var(--bg-surface-elevated)'
              }}>
                {events.map(ev => {
                  const isChecked = origemIds.includes(ev.id);
                  return (
                    <label
                      key={ev.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        fontSize: '12px',
                        cursor: 'pointer'
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleOrigemId(ev.id)}
                      />
                      <span>{ev.nome}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {/* Ativo / Inativo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={ativo}
                onChange={(e) => setAtivo(e.target.checked)}
              />
              Promoção ativa
            </label>
          </div>

          {/* Footer Buttons */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: '10px',
            marginTop: '10px',
            paddingTop: '14px',
            borderTop: '1px solid var(--border-subtle)'
          }}>
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              style={{
                background: 'var(--bg-surface-elevated)',
                color: 'var(--text-secondary)',
                padding: '10px 18px',
                borderRadius: 'var(--radius-md)',
                fontWeight: 600,
                fontSize: '13px'
              }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                background: 'var(--primary)',
                color: '#fff',
                padding: '10px 22px',
                borderRadius: 'var(--radius-md)',
                fontWeight: 700,
                fontSize: '13px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: 'var(--shadow-sm)'
              }}
            >
              <Check size={16} /> {promotion ? 'Salvar Promoção' : 'Criar Promoção'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

