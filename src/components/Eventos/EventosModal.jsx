import React, { useState, useMemo } from 'react';
import { Calendar, Plus, X, Check, Edit3, Trash2, CheckCircle2, Warehouse } from 'lucide-react';
import { addEvent, updateEvent, deleteEvent, setEventDeposit, mensagemParaTela } from '../../services/firestoreService';
import { toast } from '@plataforma/ui/avisos/toast';
import { confirmDialog } from '@plataforma/ui/confirmacao/confirmar';

export default function EventosModal({ 
  isOpen, 
  onClose, 
  events = [], 
  deposits = [], 
  currentEventId, 
  setCurrentEventId 
}) {
  const [nome, setNome] = useState('');
  const [selectedDepositoId, setSelectedDepositoId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Edição de origem
  const [editingEventId, setEditingEventId] = useState(null);
  const [editingEventName, setEditingEventName] = useState('');

  const sortedEvents = useMemo(() => {
    return [...events].sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR', { sensitivity: 'base' }));
  }, [events]);

  if (!isOpen) return null;

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!nome.trim()) return;

    try {
      setIsSubmitting(true);
      const docRef = await addEvent(nome.trim(), selectedDepositoId || null);
      setCurrentEventId(docRef.id);
      toast.success(`Origem "${nome.trim()}" criada com sucesso!`);
      setNome('');
      setSelectedDepositoId('');
    } catch (err) {
      toast.error("Erro ao cadastrar origem: " + mensagemParaTela(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartEdit = (ev, e) => {
    e.stopPropagation();
    setEditingEventId(ev.id);
    setEditingEventName(ev.nome);
  };

  const handleSaveEdit = async (evId, e) => {
    e.stopPropagation();
    if (!editingEventName.trim()) return;

    try {
      await updateEvent(evId, editingEventName.trim());
      toast.success("Origem atualizada!");
      setEditingEventId(null);
    } catch (err) {
      toast.error("Erro ao renomear origem: " + mensagemParaTela(err));
    }
  };

  const handleDelete = async (evId, evNome, e) => {
    e.stopPropagation();
    const confirmed = await confirmDialog({
      title: "Excluir Origem",
      message: `Tem certeza que deseja excluir a origem "${evNome}"?`,
      confirmText: "Sim, excluir",
      cancelText: "Cancelar",
      danger: true
    });

    if (confirmed) {
      try {
        await deleteEvent(evId);
        if (currentEventId === evId) {
          const remaining = events.filter(e => e.id !== evId);
          setCurrentEventId(remaining[0]?.id || '');
        }
        toast.success(`Origem "${evNome}" excluída.`);
      } catch (err) {
        toast.error("Erro ao excluir origem: " + mensagemParaTela(err));
      }
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0, 0, 0, 0.75)',
      backdropFilter: 'blur(4px)',
      zIndex: 70,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px'
    }}>
      <div style={{
        background: 'var(--bg-surface)',
        border: '1px solid var(--border-strong)',
        borderRadius: '20px',
        padding: '24px',
        maxWidth: '480px',
        width: '100%'
      }} className="animate-fade-in">
        {/* Cabeçalho */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Calendar size={20} color="var(--primary)" />
            <h2 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
              Gerenciar Origens / Feiras
            </h2>
          </div>
          <button onClick={onClose} style={{ background: 'transparent', color: 'var(--text-muted)' }}>
            <X size={20} />
          </button>
        </div>

        {/* Formulário Nova Origem */}
        <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px' }}>
          <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>
            Criar Nova Origem
          </label>
          <div style={{ display: 'flex', gap: '8px' }}>
            <input
              type="text"
              required
              placeholder="Ex: Shinobi Spirit"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              style={{ flex: 1 }}
            />
            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                background: 'var(--primary)',
                color: '#fff',
                padding: '0 16px',
                borderRadius: 'var(--radius-md)',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <Plus size={16} /> Criar
            </button>
          </div>

          {deposits.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}>
              <Warehouse size={13} color="var(--text-muted)" />
              <span style={{ color: 'var(--text-muted)' }}>Depósito de estoque:</span>
              <select
                value={selectedDepositoId}
                onChange={(e) => setSelectedDepositoId(e.target.value)}
                style={{
                  padding: '4px 8px',
                  fontSize: '12px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-subtle)',
                  background: 'var(--bg-surface-elevated)',
                  color: 'var(--text-primary)'
                }}
              >
                <option value="">Depósito Padrão</option>
                {deposits.map(d => (
                  <option key={d.id} value={d.id}>
                    {d.nome} {d.padrao ? '(Padrão)' : ''}
                  </option>
                ))}
              </select>
            </div>
          )}
        </form>

        {/* Lista de Origens Existentes */}
        <div>
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '8px' }}>
            ORIGENS CADASTRADAS (CLIQUE PARA SELECIONAR)
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '280px', overflowY: 'auto' }}>
            {sortedEvents.length === 0 ? (
              <div style={{ fontSize: '13px', color: 'var(--text-muted)', textAlign: 'center', padding: '16px' }}>
                Nenhuma origem criada ainda.
              </div>
            ) : (
              sortedEvents.map((ev) => {
                const isSelected = ev.id === currentEventId;
                const isEditing = editingEventId === ev.id;
                const linkedDeposit = deposits.find(d => d.id === ev.depositoId);

                return (
                  <div
                    key={ev.id}
                    onClick={() => {
                      if (!isEditing) {
                        setCurrentEventId(ev.id);
                        onClose();
                      }
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 14px',
                      borderRadius: 'var(--radius-md)',
                      background: isSelected ? 'var(--primary-light)' : 'var(--bg-surface-elevated)',
                      border: isSelected ? '1px solid var(--primary)' : '1px solid var(--border-subtle)',
                      cursor: isEditing ? 'default' : 'pointer',
                      gap: '8px'
                    }}
                  >
                    {isEditing ? (
                      <div style={{ display: 'flex', gap: '6px', flex: 1 }}>
                        <input
                          type="text"
                          value={editingEventName}
                          onChange={(e) => setEditingEventName(e.target.value)}
                          autoFocus
                          style={{ flex: 1, padding: '4px 8px', fontSize: '13px' }}
                        />
                        <button
                          type="button"
                          onClick={(e) => handleSaveEdit(ev.id, e)}
                          style={{
                            background: 'var(--primary)',
                            color: '#fff',
                            padding: '4px 10px',
                            borderRadius: 'var(--radius-sm)'
                          }}
                        >
                          <Check size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingEventId(null);
                          }}
                          style={{
                            background: 'var(--bg-surface-hover)',
                            color: 'var(--text-secondary)',
                            padding: '4px 8px',
                            borderRadius: 'var(--radius-sm)'
                          }}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: 0 }}>
                          {isSelected && <CheckCircle2 size={16} color="var(--primary)" style={{ flexShrink: 0 }} />}
                          <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                            <span style={{
                              fontWeight: 600,
                              fontSize: '14px',
                              color: isSelected ? 'var(--primary)' : 'var(--text-primary)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap'
                            }}>
                              {ev.nome}
                            </span>
                            {deposits.length > 0 && (
                              <div 
                                onClick={(e) => e.stopPropagation()} 
                                style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}
                              >
                                <Warehouse size={11} color="var(--text-muted)" />
                                <select
                                  value={ev.depositoId || ''}
                                  onChange={async (e) => {
                                    const newDepId = e.target.value;
                                    try {
                                      await setEventDeposit(ev.id, newDepId || null);
                                      toast.success(`Depósito de "${ev.nome}" atualizado!`);
                                    } catch (err) {
                                      toast.error("Erro ao alterar depósito: " + mensagemParaTela(err));
                                    }
                                  }}
                                  style={{
                                    padding: '1px 6px',
                                    fontSize: '11px',
                                    borderRadius: '4px',
                                    border: '1px solid var(--border-subtle)',
                                    background: 'var(--bg-surface)',
                                    color: linkedDeposit ? 'var(--primary)' : 'var(--text-muted)',
                                    fontWeight: linkedDeposit ? 600 : 400
                                  }}
                                >
                                  <option value="">Depósito Padrão</option>
                                  {deposits.map(d => (
                                    <option key={d.id} value={d.id}>{d.nome}</option>
                                  ))}
                                </select>
                              </div>
                            )}
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <button
                            type="button"
                            onClick={(e) => handleStartEdit(ev, e)}
                            title="Renomear origem"
                            style={{
                              background: 'transparent',
                              color: 'var(--text-muted)',
                              padding: '6px',
                              borderRadius: 'var(--radius-sm)'
                            }}
                          >
                            <Edit3 size={15} />
                          </button>

                          <button
                            type="button"
                            onClick={(e) => handleDelete(ev.id, ev.nome, e)}
                            title="Excluir origem"
                            style={{
                              background: 'transparent',
                              color: 'var(--danger)',
                              padding: '6px',
                              borderRadius: 'var(--radius-sm)'
                            }}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
