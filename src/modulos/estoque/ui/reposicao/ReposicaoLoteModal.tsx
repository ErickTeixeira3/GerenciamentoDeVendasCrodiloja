// Reposição de estoque em lote (F5-T05.c; antes `ProdutosManager.jsx` 3060-3571; EST-11 a EST-14): o depósito de
// destino, a busca e os filtros, os produtos agrupados com +1, +5, +10 e a quantidade, e o rodapé com o resumo, "Limpar"
// e a confirmação. Sobre o `Modal`, fechando só pelo X, como hoje.
import { Check, TrendingUp, Warehouse, X } from 'lucide-react';
import { useId } from 'react';

import { t } from '@plataforma/i18n/t';
import { Modal } from '@plataforma/ui/componentes/Modal';
import {
  CampoDeBusca,
  FiltrosDeClassificacao,
  GruposDeProdutos,
  SeletorDeAgrupamento,
} from '@modulos/catalogo/publico/ui/telas';
import type { Eixo } from '@modulos/catalogo/publico/dominio';
import type { AcoesDoEstoque } from '../dependencias';
import type { EstadoDoEstoque } from '../estoque/useEstoque';
import { LinhaDaReposicao } from './LinhaDaReposicao';
import { useReposicao } from './useReposicao';
import css from './ReposicaoLoteModal.module.css';

export interface PropsDaReposicao {
  readonly estoque: EstadoDoEstoque;
  /** O depósito escolhido na aba (`null` = todos). */
  readonly depositoId: string | null;
  readonly agrupamento: readonly [Eixo, (eixo: Eixo) => void];
  readonly repor: AcoesDoEstoque['repor'];
  readonly aoFechar: () => void;
}

export function ReposicaoLoteModal({ estoque, depositoId, agrupamento, repor, aoFechar }: PropsDaReposicao) {
  const id = useId();
  const r = useReposicao(estoque, depositoId, agrupamento, repor, aoFechar);
  const { filtros } = r;
  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      rotuloPor={`${id}-titulo`}
      fecharNoFundo={false}
      fecharNoEsc={false}
      classeDoFundo={css.fundo}
      classeDoPainel={`${css.painel} animate-fade-in`}
    >
      <div className={css.topo}>
        <div>
          <div className={css.tituloComIcone}>
            <TrendingUp size={20} className={css.corPrimaria} aria-hidden="true" />
            <h2 id={`${id}-titulo`} className={css.titulo}>
              {t('estoque.reposicao.titulo')}
            </h2>
          </div>
          <p className={css.subtitulo}>{t('estoque.reposicao.subtitulo')}</p>
        </div>
        <button type="button" onClick={aoFechar} className={css.fechar} aria-label={t('comum.fechar')}>
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      {estoque.depositos.length > 0 && (
        <div className={css.destino}>
          <div className={css.rotuloDoDestino}>
            <Warehouse size={15} className={css.corPrimaria} aria-hidden="true" />
            <label htmlFor={`${id}-destino`} className={css.textoDoDestino}>
              {t('estoque.reposicao.destino')}
            </label>
          </div>
          <select
            id={`${id}-destino`}
            value={r.destino}
            onChange={(ev) => r.setDestino(ev.target.value)}
            className={css.seletor}
          >
            {estoque.depositos.map((d) => (
              <option key={d.id} value={d.id}>
                🏢 {d.nome} {d.padrao ? '★' : ''}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className={css.filtros}>
        <CampoDeBusca
          valor={filtros.busca}
          aoMudar={filtros.setBusca}
          placeholder={t('estoque.reposicao.busca')}
          variante="reposicao"
        />
        <div className={css.linhaDosFiltros}>
          <div className={css.classificacoes}>
            <FiltrosDeClassificacao filtros={filtros} larguraMinima="160px" />
          </div>
          <div className={css.organizar}>
            <SeletorDeAgrupamento valor={filtros.agrupamento} aoMudar={filtros.setAgrupamento} compacto />
            {filtros.temFiltro && (
              <button
                type="button"
                onClick={filtros.limpar}
                title={t('catalogo.filtros.limpar')}
                className={css.limparFiltros}
              >
                {t('estoque.reposicao.limpar')}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className={css.lista}>
        {filtros.filtrados.length === 0 ? (
          <div className={css.nenhum}>{t('estoque.reposicao.nenhum')}</div>
        ) : (
          <GruposDeProdutos
            grupos={filtros.grupos}
            agrupamento={filtros.agrupamento}
            variante="reposicao"
            item={(p) => (
              <LinhaDaReposicao
                key={p.id}
                produto={p}
                atual={r.atualDe(p)}
                quantidade={r.quantidades[p.id]}
                aoSomar={(passo) => r.somar(p.id, passo)}
                aoMudar={(texto) => r.mudarQuantidade(p.id, texto)}
              />
            )}
          />
        )}
      </div>

      <div className={css.rodape}>
        <div>
          <div className={css.resumo}>
            {r.produtosNoLote === 0
              ? t('estoque.reposicao.nenhumSelecionado')
              : t('estoque.reposicao.noLote', { n: r.produtosNoLote })}
          </div>
          <div className={`${css.total} ${r.unidades > 0 ? css.totalPositivo : ''}`}>
            {t('estoque.reposicao.total', { unidades: r.unidades })}
          </div>
        </div>
        <div className={css.botoes}>
          {r.produtosNoLote > 0 && (
            <button type="button" onClick={r.limpar} className={css.limpar}>
              {t('estoque.reposicao.limpar')}
            </button>
          )}
          <button
            type="button"
            disabled={r.produtosNoLote === 0 || r.gravando}
            onClick={r.confirmar}
            className={`${css.confirmar} ${r.produtosNoLote === 0 ? css.confirmarVazio : ''} ${r.gravando ? css.gravando : ''}`}
          >
            <Check size={16} aria-hidden="true" />
            {r.gravando
              ? t('estoque.reposicao.gravando')
              : r.unidades > 0
                ? t('estoque.reposicao.confirmarCom', { unidades: r.unidades })
                : t('estoque.reposicao.confirmar')}
          </button>
        </div>
      </div>
    </Modal>
  );
}
