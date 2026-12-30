// Um depósito na lista (F5-T05.e; antes `DepositosModal.jsx` 530-736): nome, "Depósito Principal", "Tornar Padrão",
// renomear e excluir; a descrição; as origens ligadas e o estoque (unidades e produtos com estoque, ativos ou não).
import { Check, Edit3, Trash2 } from 'lucide-react';

import { acaoDoItem, t } from '@plataforma/i18n/t';
import type { Deposito } from '../../dominio/deposito';
import { resumoDoDeposito, type SaldoPorDeposito } from '../../dominio/saldos';
import type { GestaoDosDepositos, OrigemDoDeposito } from './useDepositos';
import css from './CartaoDoDeposito.module.css';

export interface PropsDoCartao {
  readonly deposito: Deposito;
  readonly gestao: GestaoDosDepositos;
  readonly origens: readonly OrigemDoDeposito[];
  readonly saldos: readonly SaldoPorDeposito[];
}

export function CartaoDoDeposito({ deposito: d, gestao: g, origens, saldos }: PropsDoCartao) {
  const edicao = g.edicao?.id === d.id ? g.edicao : null;
  const { produtosComEstoque, unidades } = resumoDoDeposito(saldos, d.id);
  return (
    <div className={`${css.cartao} ${d.padrao ? css.principal : ''}`}>
      {edicao ? (
        <div className={css.edicao}>
          <div className={css.camposDaEdicao}>
            <input
              type="text"
              aria-label={t('estoque.depositos.nomePlaceholder')}
              value={edicao.nome}
              onChange={(e) => g.mudarEdicao({ nome: e.target.value })}
              placeholder={t('estoque.depositos.nomePlaceholder')}
              className={css.nomeDaEdicao}
            />
            <input
              type="text"
              aria-label={t('estoque.depositos.descricaoPlaceholder')}
              value={edicao.descricao}
              onChange={(e) => g.mudarEdicao({ descricao: e.target.value })}
              placeholder={t('estoque.depositos.descricaoPlaceholder')}
              className={css.largo}
            />
          </div>
          <div className={css.botoesDaEdicao}>
            <button type="button" onClick={() => void g.salvarEdicao()} className={css.salvar}>
              <Check size={14} aria-hidden="true" /> {t('estoque.depositos.salvar')}
            </button>
            <button type="button" onClick={g.cancelarEdicao} className={css.cancelar}>
              {t('catalogo.excluir.cancelar')}
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className={css.topo}>
            <div className={css.identificacao}>
              <span className={css.nome}>{d.nome}</span>
              {d.padrao && <span className={css.selo}>{t('estoque.depositos.principal')}</span>}
            </div>
            <div className={css.acoes}>
              {!d.padrao && (
                <button
                  type="button"
                  onClick={() => void g.tornarPadrao(d.id)}
                  title={t('estoque.depositos.tornarPadraoTitulo')}
                  aria-label={acaoDoItem(t('estoque.depositos.tornarPadrao'), d.nome)}
                  className={css.tornarPadrao}
                >
                  {t('estoque.depositos.tornarPadrao')}
                </button>
              )}
              <button
                type="button"
                onClick={() => g.editar(d)}
                title={t('estoque.depositos.renomear')}
                aria-label={acaoDoItem(t('estoque.depositos.renomear'), d.nome)}
                className={css.editar}
              >
                <Edit3 size={14} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => void g.excluir(d)}
                title={t('estoque.depositos.excluir')}
                aria-label={acaoDoItem(t('estoque.depositos.excluir'), d.nome)}
                className={css.excluir}
              >
                <Trash2 size={14} aria-hidden="true" />
              </button>
            </div>
          </div>
          {d.descricao && <div className={css.descricao}>{d.descricao}</div>}
          <div className={css.resumo}>
            <div className={css.origens}>
              <span className={css.rotuloDasOrigens}>{t('estoque.depositos.origensLigadas')}</span>
              {origens.length === 0 ? (
                <span className={css.nenhuma}>{t('estoque.depositos.nenhuma')}</span>
              ) : (
                origens.map((o) => (
                  <span key={o.id} className={css.origem}>
                    {o.nome}
                  </span>
                ))
              )}
            </div>
            <div className={css.estoque}>
              <span>
                <strong>{unidades}</strong> {t('estoque.depositos.unidades')}
              </span>
              <span>•</span>
              <span>
                <strong>{produtosComEstoque}</strong> {t('estoque.depositos.produtos')}
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
