// Os filtros da aba Estoque (F5-T05.c; antes `ProdutosManager.jsx` 1570-1625 e 1862-2097; EST-05, EST-06): a busca,
// os filtros rápidos combináveis com as contagens, categoria e coleção, o contador com "Limpar filtros" e o
// agrupamento. Os filtros rápidos continuam botões (`aria-pressed`).
import { RotateCcw } from 'lucide-react';

import { t } from '@plataforma/i18n/t';
import { CampoDeBusca, FiltrosDeClassificacao, SeletorDeAgrupamento } from '@modulos/catalogo/publico/ui/telas';
import type { EstadoDoEstoque } from './useEstoque';
import css from './FiltrosDoEstoque.module.css';

export function FiltrosDoEstoque({ estoque: e }: { readonly estoque: EstadoDoEstoque }) {
  const { filtros, indicadores: k } = e;
  const rapidos = [
    { id: 'all', badge: undefined, cor: undefined, marcado: e.marcados.length === 0 },
    { id: 'ativos', badge: k.ativos, cor: css.verde },
    { id: 'inativos', badge: k.inativos, cor: css.vermelho },
    { id: 'com_estoque', badge: k.comEstoque, cor: css.azul },
    { id: 'zerados', badge: k.zerados, cor: css.ambar },
    { id: 'negativos', badge: k.negativos, cor: css.vermelho },
  ].map((f) => ({ ...f, marcado: f.marcado ?? e.marcados.includes(f.id) }));
  return (
    <div className={css.caixa}>
      <div className={css.linha}>
        <CampoDeBusca
          valor={filtros.busca}
          aoMudar={filtros.setBusca}
          placeholder={t('estoque.filtros.busca')}
          variante="estoque"
        />
        <div className={css.rapidos}>
          {rapidos.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={f.marcado}
              onClick={() => e.alternarMarcado(f.id)}
              className={`${css.rapido} ${f.marcado ? css.marcado : ''} ${f.cor ?? ''}`}
            >
              <span>{t(`estoque.filtros.${f.id}`)}</span>
              {f.badge !== undefined && <span className={css.badge}>{f.badge}</span>}
            </button>
          ))}
        </div>
      </div>
      <div className={css.linhaDeBaixo}>
        <div className={css.classificacoes}>
          <FiltrosDeClassificacao filtros={filtros} />
          <div className={css.contador}>
            <span className={css.mostrando}>
              {t('catalogo.filtros.mostrando.antes')}
              <strong>{filtros.filtrados.length}</strong>
              {t('catalogo.filtros.mostrando.depois', { total: e.produtos.length })}
            </span>
            {filtros.temFiltro && (
              <button type="button" onClick={filtros.limpar} className={css.limparFiltros}>
                <RotateCcw size={13} aria-hidden="true" /> {t('catalogo.filtros.limpar')}
              </button>
            )}
          </div>
        </div>
        <SeletorDeAgrupamento valor={filtros.agrupamento} aoMudar={filtros.setAgrupamento} />
      </div>
    </div>
  );
}
