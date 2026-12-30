// Uma categoria ou coleção na lista (F5-T05.d): o nome com a contagem de produtos (a coleção com o ícone), ou o campo
// de renomear com salvar e cancelar.
import { Check, Edit3, Layers, Trash2, X } from 'lucide-react';

import { acaoDoItem, t } from '@plataforma/i18n/t';
import type { ClassificacaoDoCatalogo } from '../../dominio/entidades';
import type { TipoDeTaxonomia } from './tipo';
import css from './AbaDaTaxonomia.module.css';

export interface PropsDaLinha {
  readonly item: ClassificacaoDoCatalogo;
  readonly tipo: TipoDeTaxonomia;
  readonly produtos: number;
  /** Sem permissão ou em só leitura, a linha não tem botões (AF-66). */
  readonly podeEditar: boolean;
  /** O nome em edição; `null` = não está sendo editada. */
  readonly editando: string | null;
  readonly aoEditar: (nome: string) => void;
  readonly aoCancelar: () => void;
  readonly aoSalvar: () => void;
  readonly aoExcluir: () => void;
}

export function LinhaDaTaxonomia({
  item,
  tipo,
  produtos,
  podeEditar,
  editando,
  aoEditar,
  aoCancelar,
  aoSalvar,
  aoExcluir,
}: PropsDaLinha) {
  const colecao = tipo === 'colecoes';
  if (podeEditar && editando !== null)
    return (
      <div className={css.linha}>
        <div className={css.edicao}>
          <input
            type="text"
            aria-label={t(`catalogo.${tipo}.renomear`)}
            value={editando}
            onChange={(e) => aoEditar(e.target.value)}
            // oxlint-disable-next-line jsx-a11y/no-autofocus -- o campo de renomear abre com o foco, como hoje
            autoFocus
            className={css.campoDaEdicao}
          />
          <button
            type="button"
            onClick={aoSalvar}
            aria-label={t('catalogo.taxonomia.salvar')}
            className={`${css.salvar} ${colecao ? css.daColecao : ''}`}
          >
            <Check size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={aoCancelar}
            aria-label={t('catalogo.taxonomia.cancelar')}
            className={css.cancelar}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  const nome = (
    <div>
      <span className={css.nome}>{item.nome}</span>
      <span className={css.contagem}>{t('catalogo.taxonomia.produtos', { n: produtos })}</span>
    </div>
  );
  return (
    <div className={css.linha}>
      {colecao ? (
        <div className={css.comIcone}>
          <span className={css.iconeDaColecao}>
            <Layers size={14} aria-hidden="true" />
          </span>
          {nome}
        </div>
      ) : (
        nome
      )}
      {podeEditar && (
        <div className={css.acoes}>
          <button
            type="button"
            onClick={() => aoEditar(item.nome)}
            title={t(`catalogo.${tipo}.renomear`)}
            aria-label={acaoDoItem(t(`catalogo.${tipo}.renomear`), item.nome)}
            className={css.editar}
          >
            <Edit3 size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={aoExcluir}
            title={t(`catalogo.${tipo}.excluir`)}
            aria-label={acaoDoItem(t(`catalogo.${tipo}.excluir`), item.nome)}
            className={css.excluir}
          >
            <Trash2 size={15} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
