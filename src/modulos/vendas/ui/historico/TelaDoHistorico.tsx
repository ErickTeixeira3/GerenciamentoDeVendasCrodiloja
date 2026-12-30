// O histórico de vendas (F5-T04.a, F9-T02; antes `components/Vendas/VendasList.jsx`; VENHIS-*): título e filtros,
// indicadores pelo slot `vendas.historico.kpis`, lista paginada por cursor com "Carregar mais" e modal de edição.
// Desde a F13-T06 (AF-25), sobre as entidades da sessão e a `VendaListada`.
import { Receipt, RotateCcw } from 'lucide-react';
import { useCallback, useMemo, useState, type ComponentProps } from 'react';

import { useProdutosDaTela } from '@modulos/catalogo/publico/ui/produtosDaTela';
import { centavos } from '@plataforma/dominio/dinheiro';
import { formatarCentavosV1 } from '@plataforma/dominio/dinheiroLegado';
import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import { AvisoDeFalha } from '@plataforma/ui/componentes/AvisoDeFalha';
import { ListaVirtualizada } from '@plataforma/ui/componentes/ListaVirtualizada';
import { confirmDialog } from '@plataforma/ui/confirmacao/confirmar';
import { criarStoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import { useValores } from '@plataforma/ui/dados/useValores';
import { Slot } from '@plataforma/ui/layout/Slots';
import { usePodeOpcional } from '@plataforma/ui/sessao/useSessao';
import type { VendaListada } from '../../dominio/historicoV2';
import { DIAS_DO_PERIODO_PADRAO } from '../../dominio/periodoDoHistorico';
import { CartaoDaVenda } from './CartaoDaVenda';
import { useDependenciasDoHistorico, type DependenciasDoHistorico } from './dependencias';
import { EditarVendaModal } from './editar/EditarVendaModal';
import { FiltrosDoHistorico } from './FiltrosDoHistorico';
import { IndicadoresDoHistorico } from './IndicadoresDoHistorico';
import { useHistorico } from './useHistorico';
import css from './TelaDoHistorico.module.css';

/** O relógio da tela; recebe a lista só para a data ser lida de novo quando ela muda. */
const RELOGIO = (_lista: unknown) => new Date();
const STORE_VENDAS_VAZIA = criarStoreDeColecao<readonly VendaListada[]>([]);
const SEM_DADOS = Object.freeze({ vendas: [], origens: [], categorias: [], colecoes: [] });

const unidadesDe = (venda: VendaListada) => venda.itens.reduce((soma, i) => soma + (Number(i.quantidade) || 0), 0);

/**
 * A edição, com os produtos e os saldos ouvidos só enquanto ela está aberta (F14-T04.d): o histórico não mostra os
 * saldos, e ouvi-los custaria uma leitura a cada venda.
 */
function EdicaoComProdutos({
  listas,
  ...props
}: Omit<ComponentProps<typeof EditarVendaModal>, 'produtos'> & {
  readonly listas: DependenciasDoHistorico['listas'];
}) {
  const produtos = useProdutosDaTela(listas.produtos, listas.saldos);
  return <EditarVendaModal {...props} produtos={produtos} />;
}

export function TelaDoHistorico() {
  const {
    listas,
    registros,
    origemAtual,
    editar,
    cancelar,
    veCusto = true,
    edicaoV2,
    fontePaginada,
    fonteIndicadores,
    observarMudancas,
  } = useDependenciasDoHistorico();
  const stores = useMemo(
    () => ({
      vendas: listas.vendas ?? STORE_VENDAS_VAZIA,
      origens: listas.origens,
      categorias: listas.categorias,
      colecoes: listas.colecoes,
    }),
    [listas],
  );
  const dados = useValores(stores, SEM_DADOS);
  const [origemInicial] = useState(() => origemAtual.getState().valor);
  const h = useHistorico({
    ...dados,
    origemInicial,
    veCusto,
    ...(fontePaginada ? { fontePaginada } : {}),
    ...(fonteIndicadores ? { fonteIndicadores } : {}),
    ...(observarMudancas ? { observarMudancas } : {}),
  });
  const [editando, setEditando] = useState<VendaListada | null>(null);
  const [cancelandoId, setCancelandoId] = useState<string | null>(null);
  // Só leitura (F12-T04, AF-17; D-47): sem a ação, ou com a empresa suspensa ou a loja encerrada, os botões somem.
  const podeEditar = usePodeOpcional('venda.editar', true);
  const podeCancelar = usePodeOpcional('venda.cancelar', true);

  const nomes = useMemo(() => {
    const porId = (lista: readonly { readonly id: string; readonly nome: string }[]) =>
      new Map(lista.map((o) => [o.id, o.nome]));
    return { categorias: porId(h.categoriasEmOrdem), colecoes: porId(h.colecoesEmOrdem) };
  }, [h.categoriasEmOrdem, h.colecoesEmOrdem]);
  const nomeDaCategoria = useCallback((id: string) => nomes.categorias.get(id), [nomes]);
  const nomeDaColecao = useCallback((id: string) => nomes.colecoes.get(id), [nomes]);

  const salvarEdicao = async (vendaId: string, venda: Parameters<typeof editar>[1]) => {
    const r = await editar(vendaId, venda);
    if (r.ok && fontePaginada) h.recarregar();
    return r;
  };

  const cancelarVenda = async (venda: VendaListada) => {
    const confirmado = await confirmDialog({
      title: t('vendas.cancelar.titulo'),
      message: t('vendas.cancelar.mensagem', {
        valor: formatarCentavosV1(centavos(Math.round(venda.totalCentavos))),
        unidades: unidadesDe(venda),
      }),
      confirmText: t('vendas.cancelar.confirmar'),
      cancelText: t('vendas.cancelar.manter'),
      danger: true,
    });
    if (!confirmado) return;
    setCancelandoId(venda.id);
    const r = await cancelar(venda.id);
    setCancelandoId(null);
    if (r.ok) {
      toast.success(t('vendas.cancelar.feito'));
      if (fontePaginada) h.recarregar();
    } else toast.error(t('vendas.cancelar.erro', { mensagem: mensagemDoErro(r.erro) }));
  };

  const agora = useMemo(() => RELOGIO(h.filtradas), [h.filtradas]);
  // Sem filtro, a lista paginada só diz que o período padrão está vazio (F15-T05.d, AF-69): pode haver vendas antes.
  const semVendas = fontePaginada ? !h.comFiltros && !h.periodoAlterado : dados.vendas.length === 0;
  const vazio = !semVendas ? 'nenhumaNoFiltro' : fontePaginada ? 'nenhumaNoPeriodo' : 'nenhumaVenda';
  return (
    <div className={css.pagina}>
      <div className={css.topo}>
        <h1 className={css.titulo}>{t('vendas.historico.titulo')}</h1>
        {h.comFiltros && (
          <button type="button" className={css.limpar} onClick={h.limparFiltros}>
            <RotateCcw size={13} aria-hidden="true" /> {t('vendas.historico.limparFiltros')}
          </button>
        )}
      </div>

      <FiltrosDoHistorico historico={h} />
      <Slot
        nome="vendas.historico.kpis"
        dados={{ indicadores: h.indicadores, lucro: h.lucro, erro: h.erroDosIndicadores }}
        fallback={<IndicadoresDoHistorico indicadores={h.indicadores} lucro={h.lucro} erro={h.erroDosIndicadores} />}
      />

      {/* A página que não pôde ser lida mostra o motivo (F14-T05); o "Tentar de novo" lê e volta a ouvir. */}
      {h.erro !== null && (
        <div className={css.avisoDaLista}>
          <AvisoDeFalha
            texto={t('vendas.historico.erroDaLista', { mensagem: h.erro })}
            aoTentarDeNovo={h.tentarDeNovo}
          />
        </div>
      )}

      {h.erro !== null && h.filtradas.length === 0 ? null : h.filtradas.length === 0 && !h.carregando ? (
        <div className={css.vazio}>
          <Receipt size={48} strokeWidth={1.2} aria-hidden="true" className={css.iconeVazio} />
          <h3 className={css.tituloVazio}>{t(`vendas.historico.${vazio}`, { dias: DIAS_DO_PERIODO_PADRAO })}</h3>
          <p className={css.dicaVazio}>{t(`vendas.historico.${vazio}Dica`)}</p>
          {!semVendas && h.comFiltros && (
            <button type="button" className={css.limparVazio} onClick={h.limparFiltros}>
              {t('vendas.historico.limparFiltros')}
            </button>
          )}
        </div>
      ) : (
        <>
          <ListaVirtualizada
            itens={h.filtradas}
            alturaEstimada={180}
            className={css.lista}
            renderizarItem={(venda) => (
              <CartaoDaVenda
                key={venda.id}
                venda={venda}
                formas={registros.formasDePagamento}
                nomeDaCategoria={nomeDaCategoria}
                nomeDaColecao={nomeDaColecao}
                agora={agora}
                cancelando={cancelandoId === venda.id}
                aoEditar={podeEditar ? () => setEditando(venda) : undefined}
                aoCancelar={podeCancelar ? () => void cancelarVenda(venda) : undefined}
              />
            )}
          />
          {h.temMais && (
            <div className={css.mais}>
              <button
                type="button"
                className={css.carregarMais}
                disabled={h.carregandoMais}
                onClick={() => void h.carregarMais()}
              >
                {t(h.carregandoMais ? 'vendas.historico.carregando' : 'vendas.historico.carregarMais')}
              </button>
            </div>
          )}
        </>
      )}

      {/* O modal nasce da venda uma vez só (M12), pela chave. */}
      {editando && (
        <EdicaoComProdutos
          key={editando.id}
          listas={listas}
          venda={editando}
          registros={registros}
          origens={h.origensEmOrdem}
          editar={salvarEdicao}
          veCusto={veCusto}
          nomes={{ categoria: nomeDaCategoria, colecao: nomeDaColecao }}
          {...(edicaoV2 ? { edicaoV2 } : {})}
          aoFechar={() => setEditando(null)}
        />
      )}
    </div>
  );
}
