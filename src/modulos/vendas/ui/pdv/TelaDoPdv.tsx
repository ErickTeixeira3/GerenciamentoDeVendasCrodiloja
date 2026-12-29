// A tela do PDV (F5-T03.b2; antes `components/PDV/PDVView.jsx`; PDVCAT-*, PDVVEN-*; M10): o catálogo à esquerda e o
// carrinho, renderizado uma vez só: no painel lateral (tablet deitado, computador e telas deitadas) ou, no celular e no
// tablet em pé, na folha que a barra de baixo abre. Lê a sessão sozinha: as dependências do PDV (`ProvedorDoPdv`), o
// layout do app (`useLayoutDoApp`) e a conta (`useSessao`).
import { useEffect, useState } from 'react';
import { createStore, useStore } from 'zustand';

import { t } from '@plataforma/i18n/t';
import { BottomSheet } from '@plataforma/ui/componentes/BottomSheet';
import { useValores } from '@plataforma/ui/dados/useValores';
import { usePainelLateral } from '@plataforma/ui/hooks/useMediaQuery';
import { useLayoutDoApp } from '@plataforma/ui/layout/layout';
import { usePodeOpcional, useSessao } from '@plataforma/ui/sessao/useSessao';
import type { EstadoDasVendasPendentes } from '../vendasPendentes';
import { BarraDoCarrinho } from './BarraDoCarrinho';
import { BlocoDeDescontos } from './carrinho/BlocoDeDescontos';
import { CarrinhoDaVenda } from './carrinho/CarrinhoDaVenda';
import { FechamentoDaVenda } from './carrinho/FechamentoDaVenda';
import { useDependenciasDoPdv } from './dependencias';
import { PainelDoCatalogo } from './PainelDoCatalogo';
import { useVendaDoPdv, type VendaRegistrada } from './useVendaDoPdv';
import { VendaRegistradaModal } from './VendaRegistradaModal';
import css from './TelaDoPdv.module.css';

const STORE_PENDENTES_VAZIA = createStore<EstadoDasVendasPendentes>()(() => ({
  versao: 1,
  pendentes: [],
  rejeitadas: [],
}));
const SEM_DADOS = Object.freeze({
  produtos: [],
  categorias: [],
  origens: [],
  depositos: [],
  regras: [],
  promocoes: [],
  formas: null,
});

export function TelaDoPdv() {
  const {
    listas,
    origemAtual,
    carrinho,
    registrar,
    registros,
    rankingCategorias,
    lerFoto,
    vendasPendentes,
    registrarErro,
    online = true,
  } = useDependenciasDoPdv();
  const { produtos, categorias, origens, depositos, regras, promocoes, formas } = useValores(listas, SEM_DADOS);
  const [ranking, setRanking] = useState<Readonly<Record<string, number>> | undefined>(undefined);
  useEffect(() => {
    if (!rankingCategorias) return;
    let vivo = true;
    // Sem o ranking, as categorias ficam na ordem padrão. A falha fica no console, sem aviso na tela: o ranking só
    // ordena as categorias, e sem rede a consulta falha a cada abertura do PDV (F14-T05).
    void rankingCategorias.obterRanking(new Date()).then(
      (r) => {
        if (vivo) setRanking(r);
      },
      (erro: unknown) => console.warn('PDV: sem o ranking das categorias; fica a ordem padrão.', erro),
    );
    return () => {
      vivo = false;
    };
  }, [rankingCategorias]);
  const origemAtualId = useStore(origemAtual, (s) => s.valor);
  const criadoPor = useSessao((s) => s.conta.email) || '';
  // Só leitura (F12-T04, AF-17; D-47): empresa suspensa ou loja encerrada não registram venda.
  const podeVender = usePodeOpcional('venda.registrar', true);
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
    registros,
    criadoPor,
    ...(vendasPendentes ? { vendasPendentes } : {}),
    ...(registrarErro ? { registrarErro } : {}),
  });
  const [folhaAberta, setFolhaAberta] = useState(false);
  const [registrada, setRegistrada] = useState<VendaRegistrada | null>(null);
  const pendentesLista = useStore(vendasPendentes ?? STORE_PENDENTES_VAZIA, (s) => s.pendentes);
  const registradaPendente = Boolean(registrada && (!online || pendentesLista.some((p) => p.id === registrada.id)));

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
          formas={registros.formasDePagamento}
          forma={venda.forma}
          aoEscolherForma={venda.escolherForma}
          gravando={venda.gravando}
          aoFinalizar={() => void finalizar()}
          podeFinalizar={podeVender}
        />
      }
    />
  );

  return (
    <div className={css.pdv}>
      <PainelDoCatalogo
        produtos={produtos}
        categorias={categorias}
        {...(ranking ? { rankingCategorias: ranking } : {})}
        regra={venda.regra}
        elos={registros.elosDePreco}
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

      <VendaRegistradaModal
        venda={registrada}
        formas={registros.formasDePagamento}
        pendenteDeEnvio={registradaPendente}
        aoFechar={() => setRegistrada(null)}
      />
    </div>
  );
}
