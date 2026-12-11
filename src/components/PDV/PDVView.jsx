import React, { useState, useEffect, useMemo, useRef } from 'react';
import { CheckCircle2, ArrowRight, X } from 'lucide-react';
import { registrarVenda } from '../../services/firestoreService';
import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import { reaisDeCentavos } from '@plataforma/dominio/dinheiro';
import { depositoPadraoV1 } from '@modulos/estoque/publico/dominio';
import { configDePagamentosDeLegado } from '@modulos/pagamentos/publico/dominio';
import {
  itemPrecificavelDeProdutoV1,
  regraDeLegado,
  resolverRegraAtiva
} from '@modulos/precificacao/publico/dominio';
import { promocaoDeLegado } from '@modulos/promocoes/publico/dominio';
import { useParteDoCarrinho } from '@modulos/vendas/publico/ui';
import {
  BlocoDeDescontos,
  CarrinhoDaVenda,
  FechamentoDaVenda,
  PainelDoCatalogo,
  useFinalizarVenda
} from '@modulos/vendas/publico/ui/pdv';
import {
  adicionarAoCarrinho,
  alterarQuantidade,
  calcularCheckoutV1,
  depositoDaVendaV1,
  itemDaVendaV1,
  produtoDoCarrinhoDeLegado,
  quantidadeDeItens,
  reprecificarCarrinho,
  sincronizarComAutomatico,
  vendaDoPdvV1
} from '@modulos/vendas/publico/dominio';

// Os cálculos do PDV vêm do domínio (`checkout@1`, F2-T10a); a tela só converte centavos em reais para mostrar.
const reais = reaisDeCentavos;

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
  const [successSale, setSuccessSale] = useState(null);
  // M10: enquanto a venda é gravada, nada no carrinho muda (F5-T03.b1)
  const { finalizar, gravando } = useFinalizarVenda(carrinho, registrarVenda);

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
    if (gravando) return;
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
    if (gravando) return;
    setItens((prev) => alterarQuantidade(prev, productId, delta));
  };

  // O campo de desconto volta a zero pelo efeito de sincronização, com o carrinho vazio
  const clearCart = () => {
    if (gravando) return;
    setItens([]);
    setNotes('');
  };
  const mudarCampo = (mudar) => {
    if (!gravando) setCampo(mudar);
  };
  const escolherForma = (forma) => {
    if (!gravando) setPaymentMethod(forma);
  };

  // Cálculos financeiros, em reais para a tela
  const totalFinal = reais(checkout.totalCentavos);
  const totalItemsCount = quantidadeDeItens(itens);

  // Finalizar a venda (M10): enquanto grava, o carrinho fica travado; gravada, sai do carrinho só o que foi vendido
  const handleFinalizeSale = async () => {
    if (cart.length === 0 || gravando) return;
    if (!currentEvent) {
      toast.warning(t('pdv.venda.semOrigem'));
      return;
    }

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
    const resumo = { total: totalFinal, itemsCount: totalItemsCount, paymentMethod };

    const id = await finalizar(salePayload);
    if (id === null) return;
    setSuccessSale({ id, ...resumo });
    setIsMobileCartOpen(false);
  };

  // O carrinho (F5-T03.b1): um componente do módulo vendas, usado no painel lateral e na folha do celular
  const renderCartContent = () => (
    <CarrinhoDaVenda
      itens={itens}
      quantidadeTotal={totalItemsCount}
      deposito={currentEventDeposit ? currentEventDeposit.nome ?? '' : null}
      regraDaOrigem={regraAtiva ? currentEvent?.nome ?? '' : null}
      cabecalhoOculto={isHeaderHidden}
      travado={gravando}
      aoAlterarQuantidade={updateQuantity}
      aoLimpar={clearCart}
      fechamento={
        <FechamentoDaVenda
          descontos={
            <BlocoDeDescontos
              campo={campo}
              aoMudarCampo={mudarCampo}
              automatico={automatico}
              descontoDaRegra={regraAtiva?.descontoPadrao ?? null}
              comDesconto={checkout.descontoCentavos > 0}
              travado={gravando}
            />
          }
          checkout={checkout}
          pagamentos={contexto.pagamentos}
          forma={paymentMethod}
          aoEscolherForma={escolherForma}
          gravando={gravando}
          aoFinalizar={handleFinalizeSale}
        />
      }
    />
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
      `}</style>
    </div>
  );
}
