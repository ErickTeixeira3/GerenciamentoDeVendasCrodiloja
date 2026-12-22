// O histórico de vendas (F5-T04.a, F9-T02; antes `components/Vendas/VendasList.jsx`; VENHIS-*): título e filtros,
// indicadores pelo slot `vendas.historico.kpis`, lista paginada por cursor com "Carregar mais" e modal de edição.
import { Receipt, RotateCcw } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';

import { formatarReaisV1 } from '@plataforma/dominio/dinheiroLegado';
import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import { ListaVirtualizada } from '@plataforma/ui/componentes/ListaVirtualizada';
import { confirmDialog } from '@plataforma/ui/confirmacao/confirmar';
import { criarStoreDeColecao, type ListaDeTelaV1, type ObjetoDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import { useValores } from '@plataforma/ui/dados/useValores';
import { Slot } from '@plataforma/ui/layout/Slots';
import { usePodeOpcional } from '@plataforma/ui/sessao/useSessao';
import { CartaoDaVenda } from './CartaoDaVenda';
import { useDependenciasDoHistorico } from './dependencias';
import { EditarVendaModal } from './editar/EditarVendaModal';
import { FiltrosDoHistorico } from './FiltrosDoHistorico';
import { IndicadoresDoHistorico } from './IndicadoresDoHistorico';
import { useHistorico } from './useHistorico';
import css from './TelaDoHistorico.module.css';

/** O relógio da tela; recebe a lista só para a data ser lida de novo quando ela muda. */
const RELOGIO = (_lista: unknown) => new Date();
const STORE_VENDAS_VAZIA = criarStoreDeColecao<ListaDeTelaV1>([]);
const SEM_DADOS = Object.freeze({ vendas: [], origens: [], produtos: [], categorias: [], colecoes: [], regras: [] });

const unidadesDe = (venda: ObjetoDeTelaV1) =>
  (Array.isArray(venda['itens']) ? (venda['itens'] as Readonly<Record<string, unknown>>[]) : []).reduce(
    (soma, i) => soma + (Number(i['quantidade']) || 0),
    0,
  );

export function TelaDoHistorico() {
  const {
    listas,
    origemAtual,
    editar,
    cancelar,
    veCusto = true,
    edicaoV2,
    fontePaginada,
    fonteIndicadores,
    observarMudancas,
  } = useDependenciasDoHistorico();
  const listasComVendas = useMemo(() => ({ ...listas, vendas: listas.vendas ?? STORE_VENDAS_VAZIA }), [listas]);
  const dados = useValores(listasComVendas, SEM_DADOS);
  const [origemInicial] = useState(() => origemAtual.getState().valor);
  const h = useHistorico({
    ...dados,
    origemInicial,
    veCusto,
    ...(fontePaginada ? { fontePaginada } : {}),
    ...(fonteIndicadores ? { fonteIndicadores } : {}),
    ...(observarMudancas ? { observarMudancas } : {}),
  });
  const [editando, setEditando] = useState<ObjetoDeTelaV1 | null>(null);
  const [cancelandoId, setCancelandoId] = useState<string | null>(null);
  // Só leitura (F12-T04, AF-17; D-47): sem a ação, ou com a empresa suspensa ou a loja encerrada, os botões somem.
  const podeEditar = usePodeOpcional('venda.editar', true);
  const podeCancelar = usePodeOpcional('venda.cancelar', true);

  const nomes = useMemo(() => {
    const porId = (lista: readonly ObjetoDeTelaV1[]) =>
      new Map(lista.map((o) => [o.id, typeof o['nome'] === 'string' ? o['nome'] : undefined]));
    return { categorias: porId(h.categoriasEmOrdem), colecoes: porId(h.colecoesEmOrdem) };
  }, [h.categoriasEmOrdem, h.colecoesEmOrdem]);
  const nomeDaCategoria = useCallback((id: string) => nomes.categorias.get(id), [nomes]);
  const nomeDaColecao = useCallback((id: string) => nomes.colecoes.get(id), [nomes]);

  const salvarEdicao = async (vendaId: string, venda: Parameters<typeof editar>[1]) => {
    const r = await editar(vendaId, venda);
    if (r.ok && fontePaginada) h.recarregar();
    return r;
  };

  const cancelarVenda = async (venda: ObjetoDeTelaV1) => {
    const confirmado = await confirmDialog({
      title: t('vendas.cancelar.titulo'),
      message: t('vendas.cancelar.mensagem', {
        valor: formatarReaisV1(Number(venda['valorTotal']) || 0),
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
  const semVendas = fontePaginada ? !h.comFiltros && !h.periodoAlterado : dados.vendas.length === 0;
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
        dados={{ indicadores: h.indicadores }}
        fallback={<IndicadoresDoHistorico indicadores={h.indicadores} />}
      />

      {h.filtradas.length === 0 && !h.carregando ? (
        <div className={css.vazio}>
          <Receipt size={48} strokeWidth={1.2} aria-hidden="true" className={css.iconeVazio} />
          <h3 className={css.tituloVazio}>
            {t(semVendas ? 'vendas.historico.nenhumaVenda' : 'vendas.historico.nenhumaNoFiltro')}
          </h3>
          <p className={css.dicaVazio}>
            {t(semVendas ? 'vendas.historico.nenhumaVendaDica' : 'vendas.historico.nenhumaNoFiltroDica')}
          </p>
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
        <EditarVendaModal
          key={editando.id}
          venda={editando}
          origens={h.origensEmOrdem}
          produtos={dados.produtos}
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
