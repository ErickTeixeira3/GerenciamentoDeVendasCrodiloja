import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Plus, 
  Minus, 
  Trash2, 
  CheckCircle2, 
  CreditCard, 
  Banknote, 
  QrCode, 
  Percent,
  ShoppingBag,
  ArrowRight, 
  X, 
  Warehouse,
  Sliders,
} from 'lucide-react';
import { createSale, mensagemParaTela } from '../../services/firestoreService';
import { toast } from '@plataforma/ui/avisos/toast';
import { reaisDeCentavos } from '@plataforma/dominio/dinheiro';
import { depositoPadraoV1 } from '@modulos/estoque/publico/dominio';
import { FORMAS_V1, ajusteLigado, configDePagamentosDeLegado, textoDoAjusteV1 } from '@modulos/pagamentos/publico/dominio';
import {
  itemPrecificavelDeProdutoV1,
  regraDeLegado,
  resolverRegraAtiva
} from '@modulos/precificacao/publico/dominio';
import { promocaoDeLegado } from '@modulos/promocoes/publico/dominio';
import { useParteDoCarrinho } from '@modulos/vendas/publico/ui';
import { PainelDoCatalogo } from '@modulos/vendas/publico/ui/pdv';
import {
  adicionarAoCarrinho,
  alterarQuantidade,
  alternarTipoDoDesconto,
  aplicarDescontoDaRegra,
  calcularCheckoutV1,
  depositoDaVendaV1,
  digitarDesconto,
  itemDaVendaV1,
  podeAplicarDescontoDaRegra,
  podeRestaurarAutomatico,
  produtoDoCarrinhoDeLegado,
  quantidadeDeItens,
  reprecificarCarrinho,
  restaurarAutomatico,
  sincronizarComAutomatico,
  vendaDoPdvV1
} from '@modulos/vendas/publico/dominio';

// Os cálculos do PDV vêm do domínio (`checkout@1`, F2-T10a); a tela só converte centavos em reais para mostrar.
const reais = reaisDeCentavos;
// Ícones das formas de pagamento: o registro `pagamentos.formas` não conhece a interface.
const ICONES_DAS_FORMAS = { pix: QrCode, dinheiro: Banknote, debito: CreditCard, credito: CreditCard };

export default function PDVView({ 
  products, 
  categories, 
  deposits = [],
  priceRules = [],
  promotions = [],
  paymentDiscounts = {},
  sales = [],
  currentEvent, 
  user,
  onGoToProducts,
  isHeaderHidden = false,
  setIsHeaderHidden = () => {},
  carrinho // F4-T01.d (D-24): o rascunho do carrinho, da sessão
}) {
  // Identificação do depósito vinculado à origem atual
  const currentEventDeposit = useMemo(() => {
    if (!currentEvent?.depositoId) return null;
    return deposits.find(d => d.id === currentEvent.depositoId) || null;
  }, [currentEvent, deposits]);

  // Depósito padrão e regra de preço ativa da origem (a primeira, M4)
  const defaultDeposit = useMemo(() => depositoPadraoV1(deposits), [deposits]);
  const regraAtiva = useMemo(
    () => resolverRegraAtiva(priceRules.map(regraDeLegado), currentEvent?.id ?? null),
    [currentEvent, priceRules]
  );

  // Carrinho: rascunho da sessão, que sobrevive à troca de tela e ao recarregamento (F4-T01.d); `cart` é a forma gravada
  const [itens, setItens] = useParteDoCarrinho(carrinho, 'itens');
  const cart = useMemo(() => itens.map(itemDaVendaV1), [itens]);
  const [paymentMethod, setPaymentMethod] = useParteDoCarrinho(carrinho, 'formaDePagamento'); // 'pix', 'dinheiro', 'debito', 'credito'
  const [notes, setNotes] = useParteDoCarrinho(carrinho, 'observacao');

  // Campo de desconto: a máquina do checkout@1 (automático, manual e desconto da regra, com o M6)
  const [campo, setCampo] = useParteDoCarrinho(carrinho, 'campo');
  
  // Modal de sucesso ou finalização no mobile
  const [isMobileCartOpen, setIsMobileCartOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successSale, setSuccessSale] = useState(null);

  // checkout@1: promoções, desconto da forma, automático, desconto do campo, total, comissão, taxa e natureza
  const contexto = useMemo(() => ({
    origemId: currentEvent?.id ?? null,
    regra: regraAtiva,
    promocoes: promotions.map(promocaoDeLegado),
    pagamentos: configDePagamentosDeLegado(paymentDiscounts),
    formaId: paymentMethod
  }), [currentEvent?.id, regraAtiva, promotions, paymentDiscounts, paymentMethod]);
  const checkout = useMemo(() => calcularCheckoutV1(itens, contexto, campo), [itens, contexto, campo]);
  const automatico = checkout.automaticoCentavos;

  // Enquanto ninguém mexe, o campo acompanha o automático, inclusive ao trocar a forma de pagamento (M6)
  const formaAnteriorRef = useRef(paymentMethod);
  useEffect(() => {
    const formaMudou = formaAnteriorRef.current !== paymentMethod;
    formaAnteriorRef.current = paymentMethod;
    setCampo((atual) => sincronizarComAutomatico(atual, { carrinhoVazio: itens.length === 0, automatico, formaMudou }));
  }, [automatico, itens.length, paymentMethod, setCampo]);
  // Quantas unidades de cada produto estão no carrinho, para os cards do catálogo
  const quantidades = useMemo(() => new Map(cart.map((c) => [c.produtoId, c.quantidade])), [cart]);

  // Manipulação do Carrinho
  const addToCart = (product) => {
    setItens((prev) => adicionarAoCarrinho(prev, produtoDoCarrinhoDeLegado(product), regraAtiva));
  };

  // Recalcula preços quando a regra ativa muda e, uma vez, quando os produtos chegam (carrinho restaurado, F4-T01.d)
  const produtosCarregados = products.length > 0;
  useEffect(() => {
    if (itens.length === 0) return;
    const atuais = new Map(products.map((p) => [p.id, itemPrecificavelDeProdutoV1(p)]));
    setItens((prev) => reprecificarCarrinho(prev, atuais, regraAtiva));
  }, [regraAtiva, produtosCarregados, setItens]);

  const updateQuantity = (productId, delta) => {
    setItens((prev) => alterarQuantidade(prev, productId, delta));
  };

  // O campo de desconto volta a zero pelo efeito de sincronização, com o carrinho vazio
  const clearCart = () => {
    setItens([]);
    setNotes('');
  };

  // Cálculos financeiros, em reais para a tela
  const subtotal = reais(checkout.subtotalCentavos);
  const discountValue = reais(checkout.descontoCentavos);
  const totalFinal = reais(checkout.totalCentavos);
  const totalItemsCount = quantidadeDeItens(itens);
  const discountType = campo.entrada.modo === 'valor' ? 'val' : 'pct';
  const discount = campo.entrada.modo === 'valor' ? reais(campo.entrada.centavos) : campo.entrada.bp / 100;

  // Finalizar a Venda no Firestore
  const handleFinalizeSale = async () => {
    if (cart.length === 0) return;
    if (!currentEvent) {
      toast.warning("Por favor, crie ou selecione uma origem no topo antes de registrar a venda!");
      return;
    }

    try {
      setIsSubmitting(true);

      // Documento da venda no formato de hoje, com a auditoria do desconto
      const deposito = depositoDaVendaV1(currentEvent?.depositoId || null, deposits, defaultDeposit);
      const salePayload = vendaDoPdvV1(itens, campo, checkout, {
        origem: { id: currentEvent.id, nome: currentEvent.nome },
        deposito,
        regra: regraAtiva,
        formaId: paymentMethod,
        observacoes: notes,
        criadoPor: user?.email || ''
      });

      const docRef = await createSale(salePayload);
      
      setSuccessSale({
        id: docRef.id,
        total: totalFinal,
        itemsCount: totalItemsCount,
        paymentMethod
      });

      toast.success("Venda registrada com sucesso!");
      clearCart();
      setIsMobileCartOpen(false);
    } catch (error) {
      console.error("Erro ao salvar venda:", error);
      toast.error("Houve um erro ao registrar a venda: " + mensagemParaTela(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Renderizador do Conteúdo do Carrinho (usado tanto no painel lateral quanto no modal mobile)
  const renderCartContent = () => (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Cabeçalho do Carrinho */}
      <div 
        className="cart-header-section"
        style={{
          padding: isHeaderHidden ? '0 18px' : '14px 18px',
          maxHeight: isHeaderHidden ? '0px' : '65px',
          opacity: isHeaderHidden ? 0 : 1,
          overflow: 'hidden',
          pointerEvents: isHeaderHidden ? 'none' : 'auto',
          borderBottom: isHeaderHidden ? 'none' : '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          transition: 'all 0.28s cubic-bezier(0.4, 0, 0.2, 1)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <ShoppingBag size={20} color="var(--primary)" />
          <h2 style={{ fontSize: '18px', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
            Venda Atual
          </h2>
          {totalItemsCount > 0 && (
            <span className="badge badge-primary">{totalItemsCount}</span>
          )}
          {currentEventDeposit && (
            <span 
              title={`Baixa de estoque vinculada ao depósito: ${currentEventDeposit.nome}`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '2px 8px',
                fontSize: '11px',
                fontWeight: 600,
                borderRadius: '999px',
                background: 'rgba(217, 70, 239, 0.12)',
                color: 'var(--primary)',
                border: '1px solid rgba(217, 70, 239, 0.3)'
              }}
            >
              <Warehouse size={12} />
              {currentEventDeposit.nome}
            </span>
          )}

          {regraAtiva && (
            <span 
              title={`Regra de preço ativa para ${currentEvent.nome}`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '2px 8px',
                fontSize: '11px',
                fontWeight: 600,
                borderRadius: '999px',
                background: 'rgba(59, 130, 246, 0.12)',
                color: '#3b82f6',
                border: '1px solid rgba(59, 130, 246, 0.3)'
              }}
            >
              <Sliders size={12} />
              Regra Ativa
            </span>
          )}
        </div>

        {cart.length > 0 && (
          <button
            onClick={clearCart}
            style={{
              background: 'transparent',
              color: 'var(--text-muted)',
              fontSize: '13px',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              padding: '4px 8px'
            }}
          >
            <Trash2 size={14} /> Limpar
          </button>
        )}
      </div>

      {/* Lista de Itens */}
      <div 
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '10px 14px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}
      >
        {cart.length === 0 ? (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
            color: 'var(--text-muted)',
            textAlign: 'center',
            padding: '20px'
          }}>
            <ShoppingBag size={48} strokeWidth={1.2} style={{ marginBottom: '12px', opacity: 0.4 }} />
            <p style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Carrinho vazio</p>
            <p style={{ fontSize: '13px', marginTop: '4px' }}>Toque nos produtos ao lado para adicionar à venda rápida.</p>
          </div>
        ) : (
          cart.map((item) => (
            <div
              key={item.produtoId}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 12px',
                background: 'var(--bg-surface-elevated)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-strong)',
                gap: '10px'
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontWeight: 600,
                  fontSize: '14px',
                  color: 'var(--text-primary)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}>
                  {item.nome}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  R$ {item.precoUnitario.toFixed(2).replace('.', ',')} cada
                </div>
              </div>

              {/* Controles de Quantidade táteis grandes */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <button
                  onClick={() => updateQuantity(item.produtoId, -1)}
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-surface-hover)',
                    color: 'var(--text-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <Minus size={14} />
                </button>

                <span style={{
                  minWidth: '24px',
                  textAlign: 'center',
                  fontWeight: 700,
                  fontSize: '14px',
                  color: 'var(--text-primary)'
                }}>
                  {item.quantidade}
                </span>

                <button
                  onClick={() => updateQuantity(item.produtoId, 1)}
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-surface-hover)',
                    color: 'var(--text-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <Plus size={14} />
                </button>
              </div>

              {/* Subtotal do item */}
              <div style={{
                fontWeight: 700,
                fontSize: '14px',
                color: 'var(--text-primary)',
                minWidth: '65px',
                textAlign: 'right'
              }}>
                R$ {item.subtotal.toFixed(2).replace('.', ',')}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Seção de Fechamento / Pagamento */}
      {cart.length > 0 && (
        <div 
          className="cart-footer-section"
          style={{
            padding: '14px 18px',
            background: 'var(--bg-surface)',
            borderTop: '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px'
          }}
        >
          {/* Desconto */}
          <div className={`cart-discount-row ${discountValue > 0 ? 'has-discount' : 'no-discount'}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '13px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Percent size={14} /> Desconto:
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              {podeRestaurarAutomatico(campo, automatico) && (
                <button
                  type="button"
                  onClick={() => setCampo((atual) => restaurarAutomatico(atual, automatico))}
                  title="Restaurar desconto automático calculado"
                  style={{
                    background: 'rgba(34, 197, 94, 0.12)',
                    border: '1px solid rgba(34, 197, 94, 0.3)',
                    color: '#16a34a',
                    borderRadius: '4px',
                    padding: '3px 6px',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  ⚡ Auto (R$ {reais(automatico).toFixed(2).replace('.', ',')})
                </button>
              )}
              {podeAplicarDescontoDaRegra(campo, regraAtiva?.descontoPadrao ?? null) && (
                <button
                  type="button"
                  onClick={() => {
                    setCampo((atual) => aplicarDescontoDaRegra(atual, regraAtiva.descontoPadrao));
                    toast.info("Desconto padrão da regra aplicado!");
                  }}
                  title="Clique para aplicar o desconto configurado na regra de preço da origem"
                  style={{
                    background: 'rgba(234, 179, 8, 0.15)',
                    border: '1px solid rgba(234, 179, 8, 0.3)',
                    color: '#ca8a04',
                    borderRadius: '4px',
                    padding: '3px 6px',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  ⚡ Aplicar {textoDoAjusteV1(regraAtiva.descontoPadrao)}
                </button>
              )}
              <button
                onClick={() => setCampo(alternarTipoDoDesconto)}
                style={{
                  padding: '4px 8px',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '12px',
                  fontWeight: 700,
                  background: 'var(--bg-surface-hover)',
                  color: 'var(--accent)'
                }}
              >
                {discountType === 'val' ? 'R$' : '%'}
              </button>
              <input
                type="number"
                min="0"
                step="any"
                placeholder="0,00"
                value={discount || ''}
                onChange={(e) => {
                  const digitado = Number(e.target.value);
                  setCampo((atual) => digitarDesconto(atual, digitado));
                }}
                style={{
                  width: '85px',
                  padding: '6px 8px',
                  textAlign: 'right',
                  fontWeight: 600,
                  fontSize: '14px'
                }}
              />
            </div>
          </div>

          {/* Formas de Pagamento (Touch friendly) */}
          <div>
            <div className="cart-payment-title" style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '5px' }}>
              FORMA DE PAGAMENTO
            </div>
            <div className="cart-payment-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
              {FORMAS_V1.entradas().map(([id, forma]) => ({ id, label: forma.rotulo, icon: ICONES_DAS_FORMAS[id] || CreditCard, color: forma.cor })).map((m) => {
                const Icon = m.icon;
                const isSelected = paymentMethod === m.id;
                const descontoDaForma = ajusteLigado(contexto.pagamentos, m.id, 'desconto');
                const discountLabel = descontoDaForma ? textoDoAjusteV1(descontoDaForma, true) : null;

                return (
                  <button
                    key={m.id}
                    onClick={() => setPaymentMethod(m.id)}
                    className="cart-payment-btn"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '8px 4px',
                      borderRadius: 'var(--radius-md)',
                      background: isSelected ? m.color : 'var(--bg-surface-elevated)',
                      color: isSelected ? '#fff' : 'var(--text-secondary)',
                      border: isSelected ? `1px solid ${m.color}` : '1px solid var(--border-strong)',
                      gap: '3px',
                      fontWeight: 600,
                      fontSize: '12px'
                    }}
                  >
                    <Icon size={16} />
                    <span>{m.label}</span>
                    {discountLabel && (
                      <span style={{
                        fontSize: '9px',
                        fontWeight: 700,
                        background: isSelected ? 'rgba(255, 255, 255, 0.28)' : 'rgba(34, 197, 94, 0.15)',
                        color: isSelected ? '#fff' : '#16a34a',
                        padding: '1px 4px',
                        borderRadius: '3px'
                      }}>
                        {discountLabel}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Contêiner de Resumo Financeiro e Finalização */}
          <div className="cart-total-action-container" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {/* Resumo Financeiro */}
            <div className="cart-total-box" style={{
              background: 'var(--bg-surface-elevated)',
              padding: '10px 14px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-strong)'
            }}>
              <div className="cart-subtotal-row" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: 'var(--text-secondary)' }}>
                <span>Subtotal:</span>
                <span>R$ {subtotal.toFixed(2).replace('.', ',')}</span>
              </div>
              {discountValue > 0 && (
                <div className="cart-discount-summary-row" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: 'var(--danger)', marginTop: '3px' }}>
                  <span>Desconto:</span>
                  <span>- R$ {discountValue.toFixed(2).replace('.', ',')}</span>
                </div>
              )}
              {checkout.promocoesAplicadas.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', marginTop: '2px' }}>
                  {checkout.promocoesAplicadas.map((p, idx) => (
                    <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#16a34a' }}>
                      <span>{p.nome}:</span>
                      <span>- R$ {reais(p.descontoCentavos).toFixed(2).replace('.', ',')}</span>
                    </div>
                  ))}
                </div>
              )}
              {checkout.formaCentavos > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#16a34a', marginTop: '2px' }}>
                  <span>{paymentMethod.toUpperCase()} ({textoDoAjusteV1(checkout.ajusteDaForma)}):</span>
                  <span>- R$ {reais(checkout.formaCentavos).toFixed(2).replace('.', ',')}</span>
                </div>
              )}
              <div className="cart-total-row" style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                marginTop: discountValue > 0 ? '4px' : '6px',
                paddingTop: discountValue > 0 ? '4px' : '6px',
                borderTop: '1px solid var(--border-subtle)'
              }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>TOTAL A PAGAR:</span>
                <span className="total-value" style={{ fontSize: '22px', fontWeight: 800, color: 'var(--primary)' }}>
                  R$ {totalFinal.toFixed(2).replace('.', ',')}
                </span>
              </div>
            </div>

            {/* Botão de Finalizar Venda */}
            <button
              onClick={handleFinalizeSale}
              disabled={isSubmitting}
              className="cart-checkout-btn"
              title="Finalizar Venda"
              style={{
                background: 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)',
                color: '#fff',
                padding: '14px',
                borderRadius: 'var(--radius-md)',
                fontWeight: 800,
                fontSize: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
                boxShadow: '0 4px 16px rgba(56, 189, 248, 0.4)',
                opacity: isSubmitting ? 0.7 : 1,
                border: 'none',
                cursor: isSubmitting ? 'not-allowed' : 'pointer'
              }}
            >
              {isSubmitting ? (
                <span className="checkout-btn-text">Gravando...</span>
              ) : (
                <>
                  <span className="checkout-btn-text">FINALIZAR VENDA</span>
                  <ArrowRight size={20} className="checkout-btn-icon" />
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div style={{
      display: 'flex',
      flex: 1,
      height: '100%',
      overflow: 'hidden',
      position: 'relative'
    }}>
      {/* PAINEL ESQUERDO: o catálogo (F5-T03.a), com a busca, as categorias, os cards e a foto ampliada */}
      <PainelDoCatalogo
        produtos={products}
        categorias={categories}
        vendas={sales || []}
        regra={regraAtiva}
        quantidades={quantidades}
        aoAdicionar={addToCart}
        aoRemoverUm={(produtoId) => updateQuantity(produtoId, -1)}
        cabecalhoOculto={isHeaderHidden}
        definirCabecalhoOculto={setIsHeaderHidden}
        aoIrParaProdutos={onGoToProducts}
      />

      {/* PAINEL DIREITO: TICKET DA VENDA (VISÍVEL NO TABLET S6 LITE LANDSCAPE E COMPUTADOR) */}
      <aside style={{
        width: '380px',
        maxWidth: '40%',
        background: 'var(--bg-surface)',
        display: 'none', // habilitado via media query ou inline abaixo
        flexDirection: 'column'
      }} className="desktop-cart-panel">
        {renderCartContent()}
      </aside>

      {/* BARRA FLUTUANTE INFERIOR (CELULARES E TABLET EM MODO RETRATO) */}
      {cart.length > 0 && (
        <div 
          onClick={() => setIsMobileCartOpen(true)}
          className="mobile-cart-bar"
          style={{
            position: 'absolute',
            bottom: '12px',
            left: '12px',
            right: '12px',
            background: 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)',
            color: '#fff',
            borderRadius: 'var(--radius-lg)',
            padding: '14px 18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 8px 24px rgba(56, 189, 248, 0.45)',
            cursor: 'pointer',
            zIndex: 30
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              background: 'rgba(0,0,0,0.2)',
              borderRadius: 'var(--radius-full)',
              width: '32px',
              height: '32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800
            }}>
              {totalItemsCount}
            </div>
            <div>
              <div style={{ fontSize: '13px', opacity: 0.9 }}>Toque para fechar a venda</div>
              <div style={{ fontSize: '18px', fontWeight: 800 }}>
                R$ {totalFinal.toFixed(2).replace('.', ',')}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, fontSize: '14px' }}>
            <span>Pagar</span>
            <ArrowRight size={18} />
          </div>
        </div>
      )}

      {/* MODAL / BOTTOM SHEET MOBILE PARA FINALIZAR VENDA */}
      {isMobileCartOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(4px)',
          zIndex: 50,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-end'
        }}>
          <div 
            onClick={() => setIsMobileCartOpen(false)}
            style={{ flex: 1 }} 
          />
          <div style={{
            background: 'var(--bg-surface)',
            borderTopLeftRadius: '24px',
            borderTopRightRadius: '24px',
            height: '85vh',
            maxHeight: '750px',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            border: '1px solid var(--border-strong)',
            position: 'relative'
          }} className="animate-slide-up">
            <button
              onClick={() => setIsMobileCartOpen(false)}
              style={{
                position: 'absolute',
                top: '14px',
                right: '16px',
                background: 'var(--bg-surface-elevated)',
                color: 'var(--text-secondary)',
                borderRadius: 'var(--radius-full)',
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 10
              }}
            >
              <X size={18} />
            </button>
            {renderCartContent()}
          </div>
        </div>
      )}

      {/* MODAL DE SUCESSO DA VENDA */}
      {successSale && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.8)',
          backdropFilter: 'blur(5px)',
          zIndex: 60,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px'
        }}>
          <div style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-strong)',
            borderRadius: '24px',
            padding: '32px 24px',
            maxWidth: '380px',
            width: '100%',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '16px'
          }} className="animate-fade-in">
            <div style={{
              width: '72px',
              height: '72px',
              borderRadius: 'var(--radius-full)',
              background: 'var(--primary-light)',
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <CheckCircle2 size={44} />
            </div>

            <div>
              <h2 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)' }}>
                Venda Registrada!
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>
                Salva com sucesso no Firebase
              </p>
            </div>

            <div style={{
              background: 'var(--bg-surface-elevated)',
              padding: '14px 20px',
              borderRadius: 'var(--radius-md)',
              width: '100%',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
                {successSale.paymentMethod.toUpperCase()} ({successSale.itemsCount} itens)
              </span>
              <span style={{ fontSize: '20px', fontWeight: 800, color: 'var(--primary)' }}>
                R$ {successSale.total.toFixed(2).replace('.', ',')}
              </span>
            </div>

            <button
              onClick={() => setSuccessSale(null)}
              style={{
                width: '100%',
                background: 'var(--primary)',
                color: '#fff',
                padding: '14px',
                borderRadius: 'var(--radius-md)',
                fontWeight: 700,
                fontSize: '16px'
              }}
            >
              Nova Venda (Próximo Cliente)
            </button>
          </div>
        </div>
      )}

      {/* ESTILOS ESPECÍFICOS DE RESPONSIVIDADE (TABLET VS CELULAR DE LADO VS CELULAR EM PÉ) */}
      <style>{`
        /* TABLET DE LADO E COMPUTADOR (min-width: 900px) */
        @media (min-width: 900px) {
          .desktop-cart-panel {
            display: flex !important;
          }
          .mobile-cart-bar {
            display: none !important;
          }
        }

        /* CELULAR DE LADO (LANDSCAPE EM SMARTPHONES, Ex: Galaxy A55 800x360) */
        @media (orientation: landscape) and (max-height: 550px), (orientation: landscape) and (max-width: 899px) {
          .desktop-cart-panel {
            display: flex !important;
            width: 48% !important;
            max-width: 50% !important;
            min-width: 300px !important;
            border-left: 1px solid var(--border-subtle);
          }
          .mobile-cart-bar {
            display: none !important;
          }
        }

        /* COMPACTAÇÃO VISUAL ESPECÍFICA PARA CELULAR DEITADO (max-height: 520px) */
        @media (max-height: 520px) {
          .cart-footer-section {
            padding: 6px 10px !important;
            gap: 5px !important;
          }

          /* 1. Botões de pix, dinheiro, débito e crédito sem ícone */
          .cart-payment-btn svg {
            display: none !important;
          }
          .cart-payment-btn {
            padding: 6px 2px !important;
            font-size: 11px !important;
            flex-direction: row !important;
            min-height: 32px !important;
          }
          .cart-payment-grid {
            gap: 4px !important;
          }

          /* 2. "Forma de pagamento" (a escrita, não os botões) some */
          .cart-payment-title {
            display: none !important;
          }

          /* 3. Subtotal desaparece */
          .cart-subtotal-row {
            display: none !important;
          }

          /* 4. Desconto só aparece se for maior que 0 */
          .cart-discount-row.no-discount {
            display: none !important;
          }
          .cart-discount-row {
            padding: 2px 0 !important;
            margin: 0 !important;
          }

          /* 5. Finalizar compra fica na mesma linha que o total, à direita, virando um botão quadrado com uma setinha, sem escrita */
          .cart-total-action-container {
            display: flex !important;
            flex-direction: row !important;
            align-items: stretch !important;
            gap: 8px !important;
          }

          .cart-total-action-container .cart-total-box {
            flex: 1 !important;
            padding: 4px 8px !important;
            display: flex !important;
            flex-direction: column !important;
            justify-content: center !important;
            margin: 0 !important;
          }

          .cart-total-action-container .cart-total-row {
            margin-top: 0 !important;
            padding-top: 0 !important;
            border-top: none !important;
          }

          .cart-total-box .total-value {
            font-size: 17px !important;
          }

          .cart-checkout-btn {
            width: 48px !important;
            min-width: 48px !important;
            max-width: 48px !important;
            height: auto !important;
            min-height: 44px !important;
            padding: 0 !important;
            border-radius: var(--radius-md) !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            box-shadow: none !important;
            flex-shrink: 0 !important;
          }

          .cart-checkout-btn .checkout-btn-text {
            display: none !important;
          }

          .cart-checkout-btn .checkout-btn-icon {
            width: 22px !important;
            height: 22px !important;
            margin: 0 !important;
          }
        }
      `}</style>
    </div>
  );
}
