// Um produto na aba Estoque (F5-T05.c; antes `ProdutosManager.jsx` 1626-1856; EST-07 a EST-10): categoria, coleção,
// situação, nome e preços; o estoque no depósito (ou a soma); com um depósito escolhido, −1, +1 e "Definir X", que
// abre o campo (Enter salva, Esc cancela). Sem `aoPasso` ou `aoEditar`, o botão não aparece (F15-T05.d, AF-66).
import { AlertTriangle, Check, Edit3, History, Layers, Minus, Plus, X } from 'lucide-react';
import { memo } from 'react';

import { formatarCentavosV1 } from '@plataforma/dominio/dinheiroLegado';
import { acaoDoItem, t } from '@plataforma/i18n/t';
import type { ProdutoDaTela } from '@modulos/catalogo/publico/ui/telas';
import type { Deposito } from '../../dominio/deposito';
import css from './LinhaDoEstoque.module.css';

export interface PropsDaLinha {
  readonly produto: ProdutoDaTela;
  readonly estoque: number;
  readonly categoria: string;
  readonly colecao: string | undefined;
  /** O depósito escolhido; `null` = todos. */
  readonly deposito: Deposito | null;
  readonly temDepositos: boolean;
  /** O valor digitado em "Definir X"; `null` = sem edição. */
  readonly edicao: string | null;
  readonly aoMudarEdicao: (valor: string) => void;
  readonly aoEditar: (() => void) | undefined;
  readonly aoCancelar: () => void;
  readonly aoSalvar: () => void;
  readonly aoPasso: ((delta: number) => void) | undefined;
  readonly aoHistorico?: () => void;
}

export const LinhaDoEstoque = memo(function LinhaDoEstoque(props: PropsDaLinha) {
  const { produto: p, estoque, categoria, colecao, deposito, edicao, aoPasso, aoEditar } = props;
  const negativo = estoque < 0;
  return (
    <div className={`${css.linha} ${negativo ? css.negativo : ''}`}>
      <div className={css.produto}>
        <div className={css.etiquetas}>
          <span className="badge badge-primary">{categoria}</span>
          {colecao && (
            <span className={`badge ${css.colecao}`}>
              <Layers size={11} aria-hidden="true" /> {colecao}
            </span>
          )}
          <span className={p.ativo ? css.ativo : css.inativo}>
            {t(p.ativo ? 'catalogo.produto.ativo' : 'estoque.linha.inativo')}
          </span>
        </div>
        <div className={css.nome}>{p.nome}</div>
        <div className={css.precos}>
          {t('estoque.linha.preco', { preco: formatarCentavosV1(p.precoCentavos) })}
          {p.custoCentavos !== null &&
            p.custoCentavos > 0 &&
            t('estoque.linha.custo', { custo: formatarCentavosV1(p.custoCentavos) })}
        </div>
      </div>

      <div className={css.lado}>
        <div className={css.atual}>
          <span className={css.rotulo}>{t('estoque.linha.atual')}</span>
          <div className={`${css.valor} ${negativo ? css.valorNegativo : estoque === 0 ? css.valorZerado : ''}`}>
            {negativo && <AlertTriangle size={18} aria-hidden="true" />}
            <span>{estoque}</span>
            <span className={css.un}>{t('catalogo.form.un')}</span>
          </div>
          {deposito ? (
            <div className={css.noDeposito}>{t('estoque.linha.noDeposito', { nome: deposito.nome })}</div>
          ) : props.temDepositos ? (
            <div className={css.somado}>{t('estoque.linha.somado')}</div>
          ) : null}
        </div>

        {deposito && (aoPasso || aoEditar) && (
          <div className={css.ajuste}>
            {edicao !== null ? (
              <div className={css.edicao}>
                <input
                  type="number"
                  step="1"
                  aria-label={t('estoque.linha.quantidadeDe', { nome: p.nome })}
                  // oxlint-disable-next-line jsx-a11y/no-autofocus -- o campo abre com o foco, como hoje
                  autoFocus
                  value={edicao}
                  onChange={(e) => props.aoMudarEdicao(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') props.aoSalvar();
                    if (e.key === 'Escape') props.aoCancelar();
                  }}
                  className={css.campo}
                />
                <button type="button" onClick={props.aoSalvar} title={t('estoque.linha.salvar')} className={css.salvar}>
                  <Check size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={props.aoCancelar}
                  title={t('estoque.linha.cancelar')}
                  className={css.cancelar}
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </div>
            ) : (
              <>
                {aoPasso && (
                  <>
                    <button
                      type="button"
                      onClick={() => aoPasso(-1)}
                      title={t('estoque.linha.menos')}
                      aria-label={acaoDoItem(t('estoque.linha.menos'), p.nome)}
                      className={css.passo}
                    >
                      <Minus size={14} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => aoPasso(1)}
                      title={t('estoque.linha.mais')}
                      aria-label={acaoDoItem(t('estoque.linha.mais'), p.nome)}
                      className={css.passo}
                    >
                      <Plus size={14} aria-hidden="true" />
                    </button>
                  </>
                )}
                {aoEditar && (
                  <button
                    type="button"
                    onClick={aoEditar}
                    title={t('estoque.linha.definirTitulo')}
                    aria-label={acaoDoItem(t('estoque.linha.definir'), p.nome)}
                    className={css.definir}
                  >
                    <Edit3 size={12} aria-hidden="true" /> {t('estoque.linha.definir')}
                  </button>
                )}
              </>
            )}
          </div>
        )}
        {props.aoHistorico && (
          <button
            type="button"
            onClick={props.aoHistorico}
            title={t('estoque.movimentos.abrir')}
            aria-label={acaoDoItem(t('estoque.movimentos.abrir'), p.nome)}
            className={css.historico}
          >
            <History size={15} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
});
