// A tela do PDV (F5-T03.b2; antes `components/PDV/PDVView.jsx`; PDVCAT-*, PDVVEN-*; M10): o catálogo à esquerda e o
// carrinho, renderizado uma vez só: no painel lateral (tablet deitado, computador e telas deitadas) ou, no celular e no
// tablet em pé, na folha que a barra de baixo abre. Lê a sessão sozinha: as dependências do PDV (`ProvedorDoPdv`), o
// layout do app (`useLayoutDoApp`) e a conta (`useSessao`).
import { useState } from 'react';
import { useStore } from 'zustand';

import { t } from '@plataforma/i18n/t';
import { BottomSheet } from '@plataforma/ui/componentes/BottomSheet';
import { useValores } from '@plataforma/ui/dados/useValores';
import { usePainelLateral } from '@plataforma/ui/hooks/useMediaQuery';
import { useLayoutDoApp } from '@plataforma/ui/layout/layout';
import { useSessao } from '@plataforma/ui/sessao/useSessao';
import { BarraDoCarrinho } from './BarraDoCarrinho';
import { BlocoDeDescontos } from './carrinho/BlocoDeDescontos';
import { CarrinhoDaVenda } from './carrinho/CarrinhoDaVenda';
import { FechamentoDaVenda } from './carrinho/FechamentoDaVenda';
import { useDependenciasDoPdv } from './dependencias';
import { PainelDoCatalogo } from './PainelDoCatalogo';
import { useVendaDoPdv, type VendaRegistrada } from './useVendaDoPdv';
import { VendaRegistradaModal } from './VendaRegistradaModal';
import css from './TelaDoPdv.module.css';

// Antes das listas chegarem, as vazias de antes (F4-T01.c).
const SEM_DADOS = Object.freeze({
  produtos: [],
  categorias: [],
  origens: [],
  depositos: [],
  regras: [],
  promocoes: [],
  vendas: [],
  formas: {},
});

export function TelaDoPdv() {
  const { listas, origemAtual, carrinho, registrar, lerFoto } = useDependenciasDoPdv();
  const { produtos, categorias, origens, depositos, regras, promocoes, vendas, formas } = useValores(listas, SEM_DADOS);
  const origemAtualId = useStore(origemAtual, (s) => s.valor);
  const criadoPor = useSessao((s) => s.conta.email) || '';
  const { cabecalhoOculto, definirCabecalhoOculto, irParaSecao } = useLayoutDoApp();
  const painelLateral = usePainelLateral();
  const venda = useVendaDoPdv({
    produtos,
    origens,
    depositos,
    regras,
    promocoes,
    formas,
    origemAtualId,
    carrinho,
    registrar,
    criadoPor,
  });
  const [folhaAberta, setFolhaAberta] = useState(false);
  const [registrada, setRegistrada] = useState<VendaRegistrada | null>(null);

  const finalizar = async () => {
    const gravada = await venda.finalizar();
    if (!gravada) return;
    setRegistrada(gravada);
    setFolhaAberta(false);
  };

  const carrinhoDaVenda = (
    <CarrinhoDaVenda
      itens={venda.itens}
      quantidadeTotal={venda.unidades}
      deposito={venda.depositoDaOrigem}
      regraDaOrigem={venda.regra ? (venda.origem?.nome ?? '') : null}
      cabecalhoOculto={cabecalhoOculto}
      travado={venda.gravando}
      aoAlterarQuantidade={venda.alterarQuantidade}
      aoLimpar={venda.limpar}
      fechamento={
        <FechamentoDaVenda
          descontos={
            <BlocoDeDescontos
              descontoManual={venda.descontoManual}
              aoMudarManual={venda.mudarDescontoManual}
              aoAlternarModoManual={venda.alternarModoDescontoManual}
              ajustes={venda.checkout.ajustes}
              aoAlternarAutomatico={venda.alternarDescontoAutomatico}
              aoDefinirTodosAutomaticos={venda.definirTodosDescontosAutomaticos}
              comDesconto={venda.checkout.descontoCentavos > 0}
              travado={venda.gravando}
            />
          }
          checkout={venda.checkout}
          pagamentos={venda.pagamentos}
          forma={venda.forma}
          aoEscolherForma={venda.escolherForma}
          gravando={venda.gravando}
          aoFinalizar={() => void finalizar()}
        />
      }
    />
  );

  return (
    <div className={css.pdv}>
      <PainelDoCatalogo
        produtos={produtos}
        categorias={categorias}
        vendas={vendas}
        regra={venda.regra}
        quantidades={venda.quantidades}
        aoAdicionar={venda.adicionar}
        aoRemoverUm={(produtoId) => venda.alterarQuantidade(produtoId, -1)}
        cabecalhoOculto={cabecalhoOculto}
        definirCabecalhoOculto={definirCabecalhoOculto}
        aoIrParaProdutos={() => irParaSecao('produtos')}
        {...(lerFoto ? { lerFoto } : {})}
      />

      {painelLateral ? (
        <aside className={css.painel} aria-label={t('pdv.carrinho.titulo')}>
          {carrinhoDaVenda}
        </aside>
      ) : (
        <>
          {venda.itens.length > 0 && (
            <BarraDoCarrinho
              unidades={venda.unidades}
              totalCentavos={venda.checkout.totalCentavos}
              aoAbrir={() => setFolhaAberta(true)}
            />
          )}
          <BottomSheet aberta={folhaAberta} aoFechar={() => setFolhaAberta(false)} rotulo={t('pdv.carrinho.titulo')}>
            {carrinhoDaVenda}
          </BottomSheet>
        </>
      )}

      <VendaRegistradaModal venda={registrada} aoFechar={() => setRegistrada(null)} />
    </div>
  );
}
