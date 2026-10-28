import React, { useState, useMemo } from 'react';
import { 
  Warehouse, 
  Plus, 
  X, 
  Check, 
  Edit3, 
  Trash2, 
  Calendar, 
  Boxes, 
  CheckCircle2, 
  AlertCircle,
  Building2,
  Tag,
  ArrowRight
} from 'lucide-react';
import { 
  addDeposit, 
  updateDeposit, 
  deleteDeposit, 
  setEventDeposit,
  getProductStock
} from '../../services/firestoreService';
import { toast } from '../Common/ToastContainer';
import { confirmDialog } from '../Common/ConfirmModal';

export default function DepositosModal({ 
  isOpen, 
  onClose, 
  deposits = [], 
  events = [], 
  products = [] 
}) {
  // Estado para novo depósito
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [padrao, setPadrao] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Edição de depósito existente
  const [editingDepositId, setEditingDepositId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const [editingDescricao, setEditingDescricao] = useState('');

  // Ordenação dos depósitos: padrão primeiro, depois alfabético
  const sortedDeposits = useMemo(() => {
    return [...deposits].sort((a, b) => {
      if (a.padrao && !b.padrao) return -1;
      if (!a.padrao && b.padrao) return 1;
      return (a.nome || '').localeCompare(b.nome || '', 'pt-BR', { sensitivity: 'base' });
    });
  }, [deposits]);

  // Depósito padrão atual
  const defaultDeposit = useMemo(() => {
    return deposits.find(d => d.padrao) || deposits[0] || null;
  }, [deposits]);

  // Se o modal não estiver aberto, não renderiza
  if (!isOpen) return null;

  // Criar novo depósito
  const handleCreateDeposit = async (e) => {
    e.preventDefault();
    if (!nome.trim()) {
      toast.warning("Informe o nome do depósito!");
      return;
    }

    try {
      setIsSubmitting(true);
      // Se for o primeiro depósito, forçar como padrão
      const isFirst = deposits.length === 0;
      await addDeposit({
        nome: nome.trim(),
        descricao: descricao.trim(),
        padrao: isFirst ? true : padrao
      });

      toast.success(`Depósito "${nome.trim()}" criado com sucesso!`);
      setNome('');
      setDescricao('');
      setPadrao(false);
    } catch (err) {
      toast.error("Erro ao cadastrar depósito: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Criar depósito principal inicial com um clique
  const handleQuickCreateDefault = async () => {
    try {
      setIsSubmitting(true);
      await addDeposit({
        nome: 'Depósito Principal',
        descricao: 'Estoque central e geral de mercadorias',
        padrao: true
      });
      toast.success("Depósito Principal criado com sucesso!");
    } catch (err) {
      toast.error("Erro ao criar depósito padrão: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Iniciar edição
  const handleStartEdit = (d, e) => {
    e.stopPropagation();
    setEditingDepositId(d.id);
    setEditingName(d.nome);
    setEditingDescricao(d.descricao || '');
  };

  // Salvar edição de depósito
  const handleSaveEdit = async (dId, e) => {
    e?.stopPropagation();
    if (!editingName.trim()) {
      toast.warning("O nome do depósito não pode ficar vazio!");
      return;
    }

    try {
      await updateDeposit(dId, {
        nome: editingName.trim(),
        descricao: editingDescricao.trim()
      });
      toast.success("Depósito atualizado com sucesso!");
      setEditingDepositId(null);
    } catch (err) {
      toast.error("Erro ao atualizar depósito: " + err.message);
    }
  };

  // Definir depósito como padrão
  const handleSetDefault = async (dId, e) => {
    e?.stopPropagation();
    try {
      // Remove o status padrão dos outros depósitos e define para este
      const promises = deposits.map(d => {
        return updateDeposit(d.id, { padrao: d.id === dId });
      });
      await Promise.all(promises);
      toast.success("Depósito padrão alterado!");
    } catch (err) {
      toast.error("Erro ao definir depósito padrão: " + err.message);
    }
  };

  // Excluir depósito
  const handleDeleteDeposit = async (dId, dNome, e) => {
    e.stopPropagation();
    const linkedEvents = events.filter(ev => ev.depositoId === dId);
    let msg = `Tem certeza que deseja excluir o depósito "${dNome}"?`;
    if (linkedEvents.length > 0) {
      msg = `ATENÇÃO: Existem ${linkedEvents.length} origem(ns) vinculada(s) a este depósito (${linkedEvents.map(ev => ev.nome).join(', ')}). Ao excluir, o vínculo será desfeito. Deseja continuar?`;
    }

    const confirmed = await confirmDialog({
      title: "Excluir Depósito",
      message: msg,
      confirmText: "Sim, excluir",
      cancelText: "Cancelar",
      danger: true
    });

    if (confirmed) {
      try {
        // Desvincula origens primeiro
        if (linkedEvents.length > 0) {
          await Promise.all(linkedEvents.map(ev => setEventDeposit(ev.id, null)));
        }
        await deleteDeposit(dId);
        toast.success(`Depósito "${dNome}" excluído.`);
      } catch (err) {
        toast.error("Erro ao excluir depósito: " + err.message);
      }
    }
  };

  // Vincular/alterar depósito de uma origem
  const handleEventDepositChange = async (eventId, newDepositId, eventNome) => {
    try {
      await setEventDeposit(eventId, newDepositId || null);
      if (newDepositId) {
        const depObj = deposits.find(d => d.id === newDepositId);
        toast.success(`"${eventNome}" agora consome de "${depObj?.nome || 'Depósito'}"!`);
      } else {
        toast.info(`"${eventNome}" agora usa o depósito padrão geral.`);
      }
    } catch (err) {
      toast.error("Erro ao vincular origem ao depósito: " + err.message);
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
      backdropFilter: 'blur(5px)',
      zIndex: 65,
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
        maxWidth: '720px',
        width: '100%',
        maxHeight: '90vh',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: 'var(--shadow-lg)'
      }} className="animate-fade-in">
        
        {/* Cabeçalho do Modal */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: '18px',
          paddingBottom: '14px',
          borderBottom: '1px solid var(--border-subtle)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: 'var(--radius-md)',
              background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.2), rgba(99, 102, 241, 0.2))',
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Warehouse size={22} />
            </div>
            <div>
              <h2 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                Depósitos & Centros de Distribuição
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '3px', margin: 0 }}>
                Gerencie múltiplos estoques e vincule cada origem ao seu respectivo depósito.
              </p>
            </div>
          </div>
          <button 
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

        {/* Conteúdo com Scroll */}
        <div style={{ 
          flex: 1, 
          overflowY: 'auto', 
          display: 'flex', 
          flexDirection: 'column', 
          gap: '20px',
          paddingRight: '4px' 
        }}>

          {/* 1. SEÇÃO: FORMULÁRIO DE NOVO DEPÓSITO */}
          <div style={{
            background: 'var(--bg-surface-elevated)',
            border: '1px solid var(--border-strong)',
            borderRadius: 'var(--radius-md)',
            padding: '16px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <Plus size={16} color="var(--primary)" />
              <h3 style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                Criar Novo Depósito
              </h3>
            </div>

            <form onSubmit={handleCreateDeposit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>
                    Nome do Depósito *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Depósito Shinobi Spirit, CD São Paulo..."
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    style={{ width: '100%' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>
                    Descrição / Localização (Opcional)
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Van 1, Sala dos fundos, Estoque feira..."
                    value={descricao}
                    onChange={(e) => setDescricao(e.target.value)}
                    style={{ width: '100%' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                <label style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer',
                  fontSize: '12px',
                  color: 'var(--text-secondary)',
                  userSelect: 'none'
                }}>
                  <input
                    type="checkbox"
                    checked={padrao || deposits.length === 0}
                    disabled={deposits.length === 0}
                    onChange={(e) => setPadrao(e.target.checked)}
                    style={{ cursor: 'pointer', accentColor: 'var(--primary)' }}
                  />
                  <span>Definir como Depósito Principal (Padrão)</span>
                </label>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  style={{
                    background: 'var(--primary)',
                    color: '#fff',
                    padding: '8px 18px',
                    borderRadius: 'var(--radius-md)',
                    fontWeight: 700,
                    fontSize: '13px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    border: 'none',
                    boxShadow: 'var(--shadow-sm)'
                  }}
                >
                  <Plus size={16} /> Cadastrar Depósito
                </button>
              </div>
            </form>
          </div>

          {/* 2. SEÇÃO: VÍNCULO DE ORIGENS A DEPÓSITOS */}
          <div style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '16px'
          }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Calendar size={16} color="var(--accent)" />
                  <h3 style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                    Vínculo de Origens aos Depósitos
                  </h3>
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '12px', marginTop: '3px', margin: 0 }}>
                  As vendas realizadas no PDV da origem abaterão as mercadorias automaticamente do depósito vinculado.
                </p>
              </div>
            </div>

            {events.length === 0 ? (
              <div style={{
                padding: '16px',
                textAlign: 'center',
                background: 'var(--bg-surface-elevated)',
                borderRadius: 'var(--radius-sm)',
                color: 'var(--text-muted)',
                fontSize: '13px'
              }}>
                Nenhuma origem cadastrada no sistema ainda. Crie origens para vinculá-las a depósitos.
              </div>
            ) : deposits.length === 0 ? (
              <div style={{
                padding: '16px',
                textAlign: 'center',
                background: 'rgba(245, 158, 11, 0.1)',
                border: '1px solid rgba(245, 158, 11, 0.3)',
                borderRadius: 'var(--radius-sm)',
                color: '#f59e0b',
                fontSize: '13px'
              }}>
                Cadastre ao menos um depósito acima para poder vincular suas origens!
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {events.map((ev) => {
                  const linkedDep = deposits.find(d => d.id === ev.depositoId);
                  const isAssigned = Boolean(linkedDep);

                  return (
                    <div
                      key={ev.id}
                      style={{
                        background: 'var(--bg-surface-elevated)',
                        border: isAssigned ? '1px solid rgba(99, 102, 241, 0.3)' : '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-sm)',
                        padding: '10px 14px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '10px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '6px',
                          background: isAssigned ? 'rgba(99, 102, 241, 0.15)' : 'var(--bg-surface)',
                          color: isAssigned ? 'var(--accent)' : 'var(--text-muted)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}>
                          <Calendar size={14} />
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '13px', color: 'var(--text-primary)' }}>
                            {ev.nome}
                          </div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                            {isAssigned ? (
                              <span style={{ color: 'var(--accent)', fontWeight: 600 }}>
                                Consome de: {linkedDep.nome}
                              </span>
                            ) : (
                              <span>Sem depósito fixo (usa o depósito padrão)</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Seletor de Depósito para esta Origem */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 600 }}>
                          Depósito:
                        </span>
                        <select
                          value={ev.depositoId || ''}
                          onChange={(e) => handleEventDepositChange(ev.id, e.target.value, ev.nome)}
                          style={{
                            fontSize: '12px',
                            fontWeight: 600,
                            padding: '6px 10px',
                            borderRadius: 'var(--radius-sm)',
                            border: '1px solid var(--border-strong)',
                            background: 'var(--bg-surface)',
                            color: 'var(--text-primary)',
                            cursor: 'pointer'
                          }}
                        >
                          <option value="">(Depósito Padrão)</option>
                          {sortedDeposits.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.nome} {d.padrao ? '★' : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 3. SEÇÃO: LISTA DE DEPÓSITOS CADASTRADOS */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Boxes size={16} color="var(--primary)" />
                <h3 style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                  Depósitos Cadastrados ({deposits.length})
                </h3>
              </div>
            </div>

            {deposits.length === 0 ? (
              <div style={{
                textAlign: 'center',
                padding: '30px 20px',
                background: 'var(--bg-surface-elevated)',
                borderRadius: 'var(--radius-md)',
                border: '1px dashed var(--border-strong)'
              }}>
                <Warehouse size={36} style={{ color: 'var(--text-muted)', marginBottom: '10px' }} />
                <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '14px', marginBottom: '4px' }}>
                  Nenhum depósito cadastrado ainda
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '12px', maxWidth: '380px', margin: '0 auto 14px' }}>
                  Crie depósitos para controlar múltiplos estoques em paralelo ou use a criação rápida do depósito principal.
                </p>
                <button
                  onClick={handleQuickCreateDefault}
                  disabled={isSubmitting}
                  style={{
                    background: 'var(--primary)',
                    color: '#fff',
                    padding: '8px 16px',
                    borderRadius: 'var(--radius-md)',
                    fontWeight: 700,
                    fontSize: '12px',
                    border: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <Plus size={14} /> Criar Depósito Principal Automático
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {sortedDeposits.map((d) => {
                  const isEditing = editingDepositId === d.id;
                  const linkedEvents = events.filter(ev => ev.depositoId === d.id);
                  
                  // Total de unidades e produtos com estoque neste depósito
                  const prodsWithStock = products.filter(p => {
                    const st = getProductStock(p, d.id, defaultDeposit?.id);
                    return st > 0;
                  });
                  const totalUnits = prodsWithStock.reduce((acc, p) => acc + getProductStock(p, d.id, defaultDeposit?.id), 0);

                  return (
                    <div
                      key={d.id}
                      style={{
                        background: 'var(--bg-surface-elevated)',
                        border: d.padrao ? '1.5px solid var(--primary)' : '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-md)',
                        padding: '14px 16px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px'
                      }}
                    >
                      {isEditing ? (
                        /* Modo de Edição */
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                            <input
                              type="text"
                              value={editingName}
                              onChange={(e) => setEditingName(e.target.value)}
                              placeholder="Nome do depósito"
                              style={{ width: '100%', fontWeight: 700 }}
                            />
                            <input
                              type="text"
                              value={editingDescricao}
                              onChange={(e) => setEditingDescricao(e.target.value)}
                              placeholder="Descrição (opcional)"
                              style={{ width: '100%' }}
                            />
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
                            <button
                              onClick={(e) => handleSaveEdit(d.id, e)}
                              style={{
                                background: 'var(--primary)',
                                color: '#fff',
                                padding: '6px 12px',
                                borderRadius: 'var(--radius-sm)',
                                fontSize: '12px',
                                fontWeight: 700,
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}
                            >
                              <Check size={14} /> Salvar
                            </button>
                            <button
                              onClick={() => setEditingDepositId(null)}
                              style={{
                                background: 'transparent',
                                color: 'var(--text-muted)',
                                padding: '6px 10px',
                                fontSize: '12px'
                              }}
                            >
                              Cancelar
                            </button>
                          </div>
                        </div>
                      ) : (
                        /* Modo de Exibição */
                        <>
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            flexWrap: 'wrap',
                            gap: '10px'
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              <span style={{ fontWeight: 800, fontSize: '15px', color: 'var(--text-primary)' }}>
                                {d.nome}
                              </span>
                              {d.padrao && (
                                <span style={{
                                  background: 'rgba(56, 189, 248, 0.15)',
                                  color: 'var(--primary)',
                                  fontSize: '11px',
                                  fontWeight: 800,
                                  padding: '2px 8px',
                                  borderRadius: 'var(--radius-full)'
                                }}>
                                  ★ Depósito Principal
                                </span>
                              )}
                            </div>

                            {/* Ações do Card */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              {!d.padrao && (
                                <button
                                  onClick={(e) => handleSetDefault(d.id, e)}
                                  style={{
                                    background: 'var(--bg-surface)',
                                    color: 'var(--text-secondary)',
                                    border: '1px solid var(--border-strong)',
                                    padding: '4px 8px',
                                    borderRadius: 'var(--radius-sm)',
                                    fontSize: '11px',
                                    fontWeight: 600
                                  }}
                                  title="Tornar depósito principal"
                                >
                                  Tornar Padrão
                                </button>
                              )}

                              <button
                                onClick={(e) => handleStartEdit(d, e)}
                                style={{
                                  background: 'var(--bg-surface)',
                                  color: 'var(--text-secondary)',
                                  border: '1px solid var(--border-strong)',
                                  padding: '5px',
                                  borderRadius: 'var(--radius-sm)'
                                }}
                                title="Renomear depósito"
                              >
                                <Edit3 size={14} />
                              </button>

                              <button
                                onClick={(e) => handleDeleteDeposit(d.id, d.nome, e)}
                                style={{
                                  background: 'rgba(239, 68, 68, 0.1)',
                                  color: 'var(--danger)',
                                  border: '1px solid rgba(239, 68, 68, 0.2)',
                                  padding: '5px',
                                  borderRadius: 'var(--radius-sm)'
                                }}
                                title="Excluir depósito"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>

                          {d.descricao && (
                            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                              {d.descricao}
                            </div>
                          )}

                          {/* Indicadores do Depósito e Origens Vinculadas */}
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            flexWrap: 'wrap',
                            gap: '8px',
                            paddingTop: '8px',
                            borderTop: '1px solid var(--border-subtle)',
                            fontSize: '12px'
                          }}>
                            {/* Origens vinculadas */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                              <span style={{ color: 'var(--text-muted)', fontSize: '11px', fontWeight: 600 }}>
                                Origens vinculadas:
                              </span>
                              {linkedEvents.length === 0 ? (
                                <span style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontSize: '11px' }}>
                                  Nenhum
                                </span>
                              ) : (
                                linkedEvents.map((ev) => (
                                  <span
                                    key={ev.id}
                                    style={{
                                      background: 'rgba(99, 102, 241, 0.15)',
                                      color: 'var(--accent)',
                                      padding: '2px 8px',
                                      borderRadius: '4px',
                                      fontWeight: 700,
                                      fontSize: '11px'
                                    }}
                                  >
                                    {ev.nome}
                                  </span>
                                ))
                              )}
                            </div>

                            {/* Quantidade em Estoque neste depósito */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)' }}>
                              <span>
                                <strong>{totalUnits}</strong> unidades em estoque
                              </span>
                              <span>•</span>
                              <span>
                                <strong>{prodsWithStock.length}</strong> produtos
                              </span>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>

        {/* Rodapé do Modal */}
        <div style={{
          marginTop: '16px',
          paddingTop: '12px',
          borderTop: '1px solid var(--border-subtle)',
          display: 'flex',
          justifyContent: 'flex-end'
        }}>
          <button
            onClick={onClose}
            style={{
              background: 'var(--bg-surface-elevated)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-strong)',
              padding: '8px 20px',
              borderRadius: 'var(--radius-md)',
              fontWeight: 700,
              fontSize: '13px'
            }}
          >
            Fechar
          </button>
        </div>

      </div>
    </div>
  );
}
