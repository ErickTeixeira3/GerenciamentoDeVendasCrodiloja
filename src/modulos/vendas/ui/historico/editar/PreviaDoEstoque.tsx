// A prévia do estoque da edição (F5-T04.b; VENEDI-09): para cada produto, a quantidade de antes e a de depois, e quanto
// volta ao estoque (+) ou sai dele (−). É a mesma conta da gravação (`previaDaEdicaoV2`, F11-T04): quando a origem
// nova tem outro depósito, cada linha diz de qual depósito é.
import { RotateCcw } from 'lucide-react';

import { t } from '@plataforma/i18n/t';
import { classes } from '@plataforma/ui/componentes/classes';
import type { LinhaDaPreviaDaTela } from './edicaoDaTela';
import css from './PreviaDoEstoque.module.css';

export function PreviaDoEstoque({ previa }: { readonly previa: readonly LinhaDaPreviaDaTela[] }) {
  return (
    <div className={css.previa}>
      <div className={css.tituloDaPrevia}>
        <RotateCcw size={14} aria-hidden="true" className={css.iconeDaPrevia} />
        {t('vendas.editar.previa')}
      </div>
      {previa.length === 0 ? (
        <span className={css.semMudanca}>{t('vendas.editar.semMudanca')}</span>
      ) : (
        <div className={css.mudancas}>
          {previa.map((linha) => {
            const estorno = linha.delta > 0;
            return (
              <div key={linha.chave} className={css.mudanca}>
                <span className={css.textoDaMudanca}>
                  <strong>{linha.nome}</strong>
                  {linha.deposito === 'venda' && t('vendas.editar.noDepositoDaVenda')}
                  {linha.deposito === 'novo' && t('vendas.editar.noDepositoNovo')}
                  {t('vendas.editar.mudanca', { antes: linha.quantidadeOriginal, depois: linha.quantidadeNova })}
                </span>
                <span className={classes(css.selo, estorno ? css.seloDoEstorno : css.seloDaBaixa)}>
                  {estorno
                    ? t('vendas.editar.estorno', { n: linha.delta })
                    : t('vendas.editar.baixa', { n: linha.delta })}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
