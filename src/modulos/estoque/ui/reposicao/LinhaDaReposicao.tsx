// Um produto na reposição em lote (F5-T05.c; antes `ProdutosManager.jsx` 3373-3486): o estoque atual no destino, o
// novo (com a quantidade) e os controles +1, +5, +10 e o campo da quantidade.
import { acaoDoItem, t } from '@plataforma/i18n/t';
import type { ProdutoDaTela } from '@modulos/catalogo/publico/ui/telas';
import css from './ReposicaoLoteModal.module.css';

export interface PropsDaLinha {
  readonly produto: ProdutoDaTela;
  readonly atual: number;
  /** A quantidade a repor; ausente = nenhuma. */
  readonly quantidade: number | undefined;
  readonly aoSomar: (passo: number) => void;
  readonly aoMudar: (texto: string) => void;
}

export function LinhaDaReposicao({ produto: p, atual, quantidade, aoSomar, aoMudar }: PropsDaLinha) {
  const marcada = (quantidade ?? 0) > 0;
  return (
    <div className={`${css.linha} ${marcada ? css.linhaMarcada : ''}`}>
      <div className={css.produto}>
        <div className={css.nome}>{p.nome}</div>
        <div className={css.estoques}>
          <span>
            {t('estoque.reposicao.atual')}{' '}
            <strong className={atual < 0 ? css.atualNegativo : css.atualNormal}>
              {t('estoque.reposicao.un', { n: atual })}
            </strong>
          </span>
          {marcada && (
            <span className={css.novo}>
              {t('estoque.reposicao.novo', { novo: atual + (quantidade ?? 0), mais: quantidade ?? 0 })}
            </span>
          )}
        </div>
      </div>
      <div className={css.controles}>
        {[1, 5, 10].map((passo) => (
          <button
            key={passo}
            type="button"
            onClick={() => aoSomar(passo)}
            title={t('estoque.reposicao.somar', { passo })}
            aria-label={acaoDoItem(`+${passo}`, p.nome)}
            className={css.somar}
          >
            +{passo}
          </button>
        ))}
        <input
          type="number"
          min="0"
          step="1"
          placeholder="+0"
          aria-label={t('estoque.linha.quantidadeDe', { nome: p.nome })}
          value={quantidade ?? ''}
          onChange={(e) => aoMudar(e.target.value)}
          className={`${css.quantidade} ${marcada ? css.quantidadeMarcada : ''}`}
        />
      </div>
    </div>
  );
}
