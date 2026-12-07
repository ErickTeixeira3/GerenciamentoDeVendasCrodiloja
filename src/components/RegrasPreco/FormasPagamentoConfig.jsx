import React, { useState, useEffect } from 'react';
import { 
  CreditCard, 
  QrCode, 
  Banknote, 
  Save,
  Percent,
  DollarSign
} from 'lucide-react';
import { savePaymentDiscounts } from '../../services/firestoreService';
import { toast } from '../Common/ToastContainer';

const DEFAULT_METHODS = [
  { id: 'pix', label: 'Pix', icon: QrCode, color: '#0ea5e9' },
  { id: 'dinheiro', label: 'Dinheiro', icon: Banknote, color: '#f59e0b' },
  { id: 'debito', label: 'Cartão de Débito', icon: CreditCard, color: '#3b82f6' },
  { id: 'credito', label: 'Cartão de Crédito', icon: CreditCard, color: '#8b5cf6' }
];

export default function FormasPagamentoConfig({ paymentDiscounts = {} }) {
  const [config, setConfig] = useState({
    pix: {
      taxa: { ativo: false, tipo: 'pct', valor: 0 },
      desconto: { ativo: false, tipo: 'pct', valor: 0 }
    },
    dinheiro: {
      taxa: { ativo: false, tipo: 'pct', valor: 0 },
      desconto: { ativo: false, tipo: 'pct', valor: 0 }
    },
    debito: {
      taxa: { ativo: false, tipo: 'pct', valor: 0 },
      desconto: { ativo: false, tipo: 'pct', valor: 0 }
    },
    credito: {
      taxa: { ativo: false, tipo: 'pct', valor: 0 },
      desconto: { ativo: false, tipo: 'pct', valor: 0 }
    }
  });

  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (paymentDiscounts && Object.keys(paymentDiscounts).length > 0) {
      const nextConfig = {};
      DEFAULT_METHODS.forEach(m => {
        const d = paymentDiscounts[m.id];
        if (!d) {
          nextConfig[m.id] = {
            taxa: { ativo: false, tipo: 'pct', valor: 0 },
            desconto: { ativo: false, tipo: 'pct', valor: 0 }
          };
          return;
        }

        // Suporta tanto o novo schema { taxa, desconto } quanto o formato antigo direto
        const taxa = d.taxa || { ativo: false, tipo: 'pct', valor: 0 };
        let desconto = d.desconto;
        if (!desconto) {
          if (d.valor !== undefined) {
            desconto = {
              ativo: d.ativo || false,
              tipo: d.tipo || 'pct',
              valor: d.valor || 0
            };
          } else {
            desconto = { ativo: false, tipo: 'pct', valor: 0 };
          }
        }

        nextConfig[m.id] = { taxa, desconto };
      });
      setConfig(nextConfig);
    }
  }, [paymentDiscounts]);

  // Taxa
  const handleToggleTaxa = (id) => {
    setConfig(prev => ({
      ...prev,
      [id]: {
        ...prev[id],
        taxa: {
          ...prev[id]?.taxa,
          ativo: !prev[id]?.taxa?.ativo
        }
      }
    }));
  };

  const handleTipoTaxaChange = (id, tipo) => {
    setConfig(prev => ({
      ...prev,
      [id]: {
        ...prev[id],
        taxa: {
          ...prev[id]?.taxa,
          tipo
        }
      }
    }));
  };

  const handleValorTaxaChange = (id, val) => {
    const num = Math.max(0, parseFloat(String(val).replace(',', '.')) || 0);
    setConfig(prev => ({
      ...prev,
      [id]: {
        ...prev[id],
        taxa: {
          ...prev[id]?.taxa,
          valor: num
        }
      }
    }));
  };

  // Desconto
  const handleToggleDesconto = (id) => {
    setConfig(prev => ({
      ...prev,
      [id]: {
        ...prev[id],
        desconto: {
          ...prev[id]?.desconto,
          ativo: !prev[id]?.desconto?.ativo
        }
      }
    }));
  };

  const handleTipoDescontoChange = (id, tipo) => {
    setConfig(prev => ({
      ...prev,
      [id]: {
        ...prev[id],
        desconto: {
          ...prev[id]?.desconto,
          tipo
        }
      }
    }));
  };

  const handleValorDescontoChange = (id, val) => {
    const num = Math.max(0, parseFloat(String(val).replace(',', '.')) || 0);
    setConfig(prev => ({
      ...prev,
      [id]: {
        ...prev[id],
        desconto: {
          ...prev[id]?.desconto,
          valor: num
        }
      }
    }));
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      await savePaymentDiscounts(config);
      toast.success("Taxas e descontos salvos com sucesso!");
    } catch (err) {
      console.error(err);
      toast.error("Erro ao salvar configurações: " + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: '16px'
      }}>
        {DEFAULT_METHODS.map(m => {
          const Icon = m.icon;
          const current = config[m.id] || {
            taxa: { ativo: false, tipo: 'pct', valor: 0 },
            desconto: { ativo: false, tipo: 'pct', valor: 0 }
          };
          const isTaxaActive = current.taxa?.ativo;
          const isDescActive = current.desconto?.ativo;

          return (
            <div
              key={m.id}
              style={{
                background: 'var(--bg-surface)',
                border: (isTaxaActive || isDescActive) ? `1.5px solid ${m.color}` : '1px solid var(--border-subtle)',
                borderRadius: '16px',
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
                boxShadow: 'var(--shadow-sm)',
                transition: 'all 0.2s ease'
              }}
            >
              {/* Top Row: Method Info */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '10px',
                    background: `${m.color}18`,
                    color: m.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <Icon size={20} />
                  </div>
                  <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                    {m.label}
                  </h3>
                </div>
              </div>

              {/* SEÇÃO 1: TAXA (CUSTO OPERACIONAL / MAQUININHA) */}
              <div style={{
                background: 'var(--bg-surface-elevated)',
                padding: '12px 14px',
                borderRadius: 'var(--radius-md)',
                border: isTaxaActive ? '1px solid var(--border-strong)' : '1px solid var(--border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    TAXA (CUSTO)
                  </span>
                  <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', gap: '6px' }}>
                    <input
                      type="checkbox"
                      checked={isTaxaActive}
                      onChange={() => handleToggleTaxa(m.id)}
                      style={{ cursor: 'pointer', width: '15px', height: '15px' }}
                    />
                    <span style={{ fontSize: '11px', fontWeight: 700, color: isTaxaActive ? m.color : 'var(--text-muted)' }}>
                      {isTaxaActive ? 'Ativa' : 'Inativa'}
                    </span>
                  </label>
                </div>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '90px 1fr',
                  gap: '8px',
                  opacity: isTaxaActive ? 1 : 0.45,
                  pointerEvents: isTaxaActive ? 'auto' : 'none'
                }}>
                  <div style={{ display: 'flex', gap: '3px' }}>
                    <button
                      type="button"
                      onClick={() => handleTipoTaxaChange(m.id, 'pct')}
                      style={{
                        flex: 1,
                        padding: '6px 2px',
                        borderRadius: 'var(--radius-sm)',
                        fontWeight: 700,
                        fontSize: '11px',
                        background: current.taxa?.tipo === 'pct' ? m.color : 'var(--bg-surface)',
                        color: current.taxa?.tipo === 'pct' ? '#fff' : 'var(--text-secondary)',
                        border: '1px solid var(--border-subtle)'
                      }}
                    >
                      %
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTipoTaxaChange(m.id, 'val')}
                      style={{
                        flex: 1,
                        padding: '6px 2px',
                        borderRadius: 'var(--radius-sm)',
                        fontWeight: 700,
                        fontSize: '11px',
                        background: current.taxa?.tipo === 'val' ? m.color : 'var(--bg-surface)',
                        color: current.taxa?.tipo === 'val' ? '#fff' : 'var(--text-secondary)',
                        border: '1px solid var(--border-subtle)'
                      }}
                    >
                      R$
                    </button>
                  </div>

                  <input
                    type="number"
                    step="any"
                    min="0"
                    placeholder="0"
                    value={current.taxa?.valor || ''}
                    onChange={(e) => handleValorTaxaChange(m.id, e.target.value)}
                    style={{
                      width: '100%',
                      fontWeight: 700,
                      fontSize: '13px',
                      padding: '6px 10px'
                    }}
                  />
                </div>
              </div>

              {/* SEÇÃO 2: DESCONTO PROMOCIONAL (CLIENTE) */}
              <div style={{
                background: 'var(--bg-surface-elevated)',
                padding: '12px 14px',
                borderRadius: 'var(--radius-md)',
                border: isDescActive ? '1px solid var(--border-strong)' : '1px solid var(--border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                    DESCONTO (PROMOÇÃO)
                  </span>
                  <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', gap: '6px' }}>
                    <input
                      type="checkbox"
                      checked={isDescActive}
                      onChange={() => handleToggleDesconto(m.id)}
                      style={{ cursor: 'pointer', width: '15px', height: '15px' }}
                    />
                    <span style={{ fontSize: '11px', fontWeight: 700, color: isDescActive ? '#16a34a' : 'var(--text-muted)' }}>
                      {isDescActive ? 'Ativo' : 'Inativo'}
                    </span>
                  </label>
                </div>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '90px 1fr',
                  gap: '8px',
                  opacity: isDescActive ? 1 : 0.45,
                  pointerEvents: isDescActive ? 'auto' : 'none'
                }}>
                  <div style={{ display: 'flex', gap: '3px' }}>
                    <button
                      type="button"
                      onClick={() => handleTipoDescontoChange(m.id, 'pct')}
                      style={{
                        flex: 1,
                        padding: '6px 2px',
                        borderRadius: 'var(--radius-sm)',
                        fontWeight: 700,
                        fontSize: '11px',
                        background: current.desconto?.tipo === 'pct' ? '#16a34a' : 'var(--bg-surface)',
                        color: current.desconto?.tipo === 'pct' ? '#fff' : 'var(--text-secondary)',
                        border: '1px solid var(--border-subtle)'
                      }}
                    >
                      %
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTipoDescontoChange(m.id, 'val')}
                      style={{
                        flex: 1,
                        padding: '6px 2px',
                        borderRadius: 'var(--radius-sm)',
                        fontWeight: 700,
                        fontSize: '11px',
                        background: current.desconto?.tipo === 'val' ? '#16a34a' : 'var(--bg-surface)',
                        color: current.desconto?.tipo === 'val' ? '#fff' : 'var(--text-secondary)',
                        border: '1px solid var(--border-subtle)'
                      }}
                    >
                      R$
                    </button>
                  </div>

                  <input
                    type="number"
                    step="any"
                    min="0"
                    placeholder="0"
                    value={current.desconto?.valor || ''}
                    onChange={(e) => handleValorDescontoChange(m.id, e.target.value)}
                    style={{
                      width: '100%',
                      fontWeight: 700,
                      fontSize: '13px',
                      padding: '6px 10px'
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          style={{
            background: 'var(--primary)',
            color: '#fff',
            padding: '12px 24px',
            borderRadius: 'var(--radius-md)',
            fontWeight: 700,
            fontSize: '14px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: 'var(--shadow-md)'
          }}
        >
          <Save size={16} /> Salvar Configurações
        </button>
      </div>
    </div>
  );
}
