// O cartão de uma promoção (F5-T06.c; antes `RegrasPrecoView.jsx` 920-1120; REGRA-21): o nome, o estado,
// o alvo, as origens, as ações e a condição, o desconto e os itens (os 4 primeiros), descritos pelo domínio. Desde a
// F13-T04, a promoção é a entidade.
import { Edit3, Sparkles, Trash2 } from 'lucide-react';

import { acaoDoItem, t } from '@plataforma/i18n/t';
import { classes } from '@plataforma/ui/componentes/classes';
import { descreverPromocao } from '../../dominio/descricao';
import type { EstrategiasDePromocao, PromocaoCadastrada } from '../../dominio/promocao';
import { emTodasAsOrigens, nomesDosAlvos, quantasOrigens, type ListasDosAlvos } from './promocoesDaTela';
import css from './CartaoDaPromocao.module.css';

const ITENS_VISIVEIS = 4;

interface Props {
  readonly promocao: PromocaoCadastrada;
  readonly listas: ListasDosAlvos;
  /** O registro montado na raiz de composição (F14-T02.b), que descreve a condição de cada tipo. */
  readonly estrategias: EstrategiasDePromocao;
  /** Sem as ações, os botões não aparecem: sem permissão ou em modo somente leitura (F12-T04). */
  readonly aoAlternar?: (() => void) | undefined;
  readonly aoEditar?: (() => void) | undefined;
  readonly aoExcluir?: (() => void) | undefined;
}

export function CartaoDaPromocao({ promocao, listas, estrategias, aoAlternar, aoEditar, aoExcluir }: Props) {
  const ligada = promocao.ativo;
  const descricao = descreverPromocao(promocao, estrategias);
  const alvos = nomesDosAlvos(promocao, listas);

  return (
    <div className={classes(css.cartao, !ligada && css.pausada)}>
      <div className={css.topo}>
        <div className={css.identificacao}>
          <div className={css.nome}>
            <Sparkles size={16} className={css.iconePrimario} />
            <span>{promocao.nome}</span>
          </div>
          <span className={classes(css.estado, ligada && css.estadoAtivo)}>
            <span className={css.ponto} />
            {t(ligada ? 'precos.ativa' : 'precos.pausada')}
          </span>
          <span className={classes('badge', css.badge)}>{descricao.alvo}</span>
          {emTodasAsOrigens(promocao) ? (
            <span className={classes('badge', css.badge)}>{t('promocoes.todasAsOrigens')}</span>
          ) : (
            <span className={classes('badge badge-primary', css.badge)}>
              {t('promocoes.origens', { n: quantasOrigens(promocao) })}
            </span>
          )}
        </div>
        <div className={css.acoes}>
          {aoAlternar && (
            <button
              type="button"
              className={css.alternar}
              onClick={aoAlternar}
              aria-label={acaoDoItem(t(ligada ? 'precos.pausar' : 'precos.ativar'), promocao.nome)}
            >
              {t(ligada ? 'precos.pausar' : 'precos.ativar')}
            </button>
          )}
          {aoEditar && (
            <button
              type="button"
              className={css.editar}
              onClick={aoEditar}
              aria-label={acaoDoItem(t('precos.editar'), promocao.nome)}
            >
              <Edit3 size={13} /> {t('precos.editar')}
            </button>
          )}
          {aoExcluir && (
            <button
              type="button"
              className={css.excluir}
              onClick={aoExcluir}
              aria-label={acaoDoItem(t('precos.excluir'), promocao.nome)}
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>

      <div className={css.regra}>
        <div>
          <span className={css.apagado}>{t('promocoes.condicao')} </span>
          <strong>{descricao.condicao || t('promocoes.tipoDesconhecido')}</strong>
        </div>
        <div className={css.divisor} />
        <div>
          <span className={css.apagado}>{t('promocoes.desconto')} </span>
          <strong className={css.valorDoDesconto}>{descricao.desconto}</strong>
        </div>
        {alvos.length > 0 && (
          <>
            <div className={css.divisor} />
            <div className={css.itens}>
              <span className={css.apagado}>{t('promocoes.itens')} </span>
              {alvos.slice(0, ITENS_VISIVEIS).map((nome, i) => (
                // eslint-disable-next-line react/no-array-index-key -- os nomes podem repetir, como hoje
                <span key={i} className={css.item}>
                  {nome}
                </span>
              ))}
              {alvos.length > ITENS_VISIVEIS && (
                <span className={css.outros}>{t('promocoes.outros', { n: alvos.length - ITENS_VISIVEIS })}</span>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
