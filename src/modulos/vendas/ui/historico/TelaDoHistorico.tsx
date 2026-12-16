// O histórico de vendas (F5-T04.a; antes `components/Vendas/VendasList.jsx`; VENHIS-*): título e "Limpar filtros",
// filtros, indicadores, a lista de vendas (ou o aviso de lista vazia) e o modal de edição. Lê a sessão sozinha, pelo
// `ProvedorDoHistorico`; é a tela da seção `vendas`, carregada sob demanda.
import { Receipt, RotateCcw } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';

import { formatarReaisV1 } from '@plataforma/dominio/dinheiroLegado';
import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import { confirmDialog } from '@plataforma/ui/confirmacao/confirmar';
import type { ObjetoDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import { useValores } from '@plataforma/ui/dados/useValores';
import { CartaoDaVenda } from './CartaoDaVenda';
import { useDependenciasDoHistorico } from './dependencias';
import { EditarVendaModal } from './editar/EditarVendaModal';
import { FiltrosDoHistorico } from './FiltrosDoHistorico';
import { IndicadoresDoHistorico } from './IndicadoresDoHistorico';
import { useHistorico } from './useHistorico';
import css from './TelaDoHistorico.module.css';

/** O relógio da tela; recebe a lista só para a data ser lida de novo quando ela muda. */
const RELOGIO = (_lista: unknown) => new Date();

const SEM_DADOS = Object.freeze({ vendas: [], origens: [], produtos: [], categorias: [], colecoes: [], regras: [] });

const unidadesDe = (venda: ObjetoDeTelaV1) =>
  (Array.isArray(venda['itens']) ? (venda['itens'] as Readonly<Record<string, unknown>>[]) : []).reduce(
    (soma, i) => soma + (Number(i['quantidade']) || 0),
    0,
  );

export function TelaDoHistorico() {
  const { listas, origemAtual, editar, cancelar, veCusto = true, edicaoV2 } = useDependenciasDoHistorico();
  const dados = useValores(listas, SEM_DADOS);
  const [origemInicial] = useState(() => origemAtual.getState().valor);
  const h = useHistorico({ ...dados, origemInicial, veCusto });
  const [editando, setEditando] = useState<ObjetoDeTelaV1 | null>(null);
  // M1 (F1-T06): o "Cancelar" da venda fica travado enquanto o cancelamento roda.
  const [cancelandoId, setCancelandoId] = useState<string | null>(null);

  const nomes = useMemo(() => {
    const porId = (lista: readonly ObjetoDeTelaV1[]) =>
      new Map(lista.map((o) => [o.id, typeof o['nome'] === 'string' ? o['nome'] : undefined]));
    return { categorias: porId(h.categoriasEmOrdem), colecoes: porId(h.colecoesEmOrdem) };
  }, [h.categoriasEmOrdem, h.colecoesEmOrdem]);
  const nomeDaCategoria = useCallback((id: string) => nomes.categorias.get(id), [nomes]);
  const nomeDaColecao = useCallback((id: string) => nomes.colecoes.get(id), [nomes]);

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
    if (r.ok) toast.success(t('vendas.cancelar.feito'));
    else toast.error(t('vendas.cancelar.erro', { mensagem: mensagemDoErro(r.erro) }));
  };

  // "Hoje" e "Ontem" contam a partir de quando a lista mudou (antes, a cada desenho).
  const agora = useMemo(() => RELOGIO(dados.vendas), [dados.vendas]);
  const semVendas = dados.vendas.length === 0;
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
      <IndicadoresDoHistorico indicadores={h.indicadores} />

      {h.filtradas.length === 0 ? (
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
        <div className={css.lista}>
          {h.filtradas.map((venda) => (
            <CartaoDaVenda
              key={venda.id}
              venda={venda}
              nomeDaCategoria={nomeDaCategoria}
              nomeDaColecao={nomeDaColecao}
              agora={agora}
              cancelando={cancelandoId === venda.id}
              aoEditar={() => setEditando(venda)}
              aoCancelar={() => void cancelarVenda(venda)}
            />
          ))}
        </div>
      )}

      {/* O modal nasce da venda uma vez só (M12), pela chave. */}
      {editando && (
        <EditarVendaModal
          key={editando.id}
          venda={editando}
          origens={h.origensEmOrdem}
          produtos={dados.produtos}
          editar={editar}
          veCusto={veCusto}
          {...(edicaoV2 ? { edicaoV2 } : {})}
          aoFechar={() => setEditando(null)}
        />
      )}
    </div>
  );
}
