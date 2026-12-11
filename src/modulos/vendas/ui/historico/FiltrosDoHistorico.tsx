// Os filtros do histórico (F5-T04.a; VENHIS-01 a VENHIS-04): a origem, as categorias e as coleções (seleção
// múltipla, com "Sem categoria" e "Sem coleção") e o período.
import { Calendar, Filter, Layers, Tag } from 'lucide-react';
import { useMemo } from 'react';

import { t } from '@plataforma/i18n/t';
import { MultiSelect } from '@plataforma/ui/componentes/MultiSelect';
import type { ListaDeTelaV1, ObjetoDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import { SEM_CATEGORIA, SEM_COLECAO, TODAS, type Historico } from './useHistorico';
import css from './FiltrosDoHistorico.module.css';

const nomeDe = (o: ObjetoDeTelaV1): string => (typeof o['nome'] === 'string' ? o['nome'] : '');
const opcoesDe = (lista: ListaDeTelaV1, semId: string, semRotulo: string) => [
  ...lista.map((o) => ({ id: o.id, label: nomeDe(o) })),
  { id: semId, label: semRotulo },
];

export function FiltrosDoHistorico({ historico: h }: { readonly historico: Historico }) {
  const opcoesDeCategoria = useMemo(
    () => opcoesDe(h.categoriasEmOrdem, SEM_CATEGORIA, t('vendas.historico.semCategoria')),
    [h.categoriasEmOrdem],
  );
  const opcoesDeColecao = useMemo(
    () => opcoesDe(h.colecoesEmOrdem, SEM_COLECAO, t('vendas.historico.semColecao')),
    [h.colecoesEmOrdem],
  );
  return (
    <div className={css.barra}>
      <div className={css.selecoes}>
        <div className={css.origem}>
          <Filter size={15} aria-hidden="true" className={css.iconeApagado} />
          <select
            className={css.select}
            aria-label={t('vendas.historico.origem')}
            value={h.origemId}
            onChange={(e) => h.escolherOrigem(e.target.value)}
          >
            <option value={TODAS}>{t('vendas.historico.todasAsOrigens')}</option>
            {h.origensEmOrdem.map((o) => (
              <option key={o.id} value={o.id} className={css.opcao}>
                {nomeDe(o)}
              </option>
            ))}
          </select>
        </div>

        <MultiSelect
          icone={Tag}
          corDoIcone="var(--primary)"
          placeholder={t('vendas.historico.todasAsCategorias')}
          rotuloDeTodos={t('vendas.historico.todasAsCategorias')}
          singular={t('vendas.historico.categoria')}
          plural={t('vendas.historico.categorias')}
          opcoes={opcoesDeCategoria}
          selecionados={h.categoriasEscolhidas}
          aoMudar={h.escolherCategorias}
          larguraMinima="175px"
          corDeDestaque="var(--primary)"
        />
        <MultiSelect
          icone={Layers}
          corDoIcone="var(--cor-colecao)"
          placeholder={t('vendas.historico.todasAsColecoes')}
          rotuloDeTodos={t('vendas.historico.todasAsColecoes')}
          singular={t('vendas.historico.colecao')}
          plural={t('vendas.historico.colecoes')}
          opcoes={opcoesDeColecao}
          selecionados={h.colecoesEscolhidas}
          aoMudar={h.escolherColecoes}
          larguraMinima="175px"
          corDeDestaque="var(--cor-colecao)"
        />
      </div>

      <div className={css.periodo}>
        <Calendar size={15} aria-hidden="true" className={css.iconeApagado} />
        <input
          type="date"
          className={css.data}
          aria-label={t('vendas.historico.inicio')}
          value={h.inicio}
          onChange={(e) => h.escolherInicio(e.target.value)}
        />
        <span className={css.traco}>-</span>
        <input
          type="date"
          className={css.data}
          aria-label={t('vendas.historico.fim')}
          value={h.fim}
          onChange={(e) => h.escolherFim(e.target.value)}
        />
      </div>
    </div>
  );
}
