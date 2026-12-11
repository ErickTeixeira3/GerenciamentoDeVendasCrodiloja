// O carrinho do PDV (F5-T03.b1; antes `renderCartContent` do `PDVView.jsx`, 690-1149; PDVVEN-01 a PDVVEN-27): o
// cabeçalho ("Venda Atual", a quantidade, o depósito e a regra da origem), os itens com − e +, e o fechamento
// (descontos, forma de pagamento, resumo e "Finalizar"). Com `travado` (a venda gravando, M10), nada muda.
import { Minus, Plus, ShoppingBag, Sliders, Trash2, Warehouse } from 'lucide-react';
import type { ReactNode } from 'react';

import { t } from '@plataforma/i18n/t';
import { classes } from '@plataforma/ui/componentes/classes';
import { subtotalDoItem, type ItemDoCarrinho } from '../../../dominio/checkout/carrinho';
import { reaisV1 } from './formato';
import css from './CarrinhoDaVenda.module.css';

export interface PropsDoCarrinhoDaVenda {
  readonly itens: readonly ItemDoCarrinho[];
  readonly quantidadeTotal: number;
  /** O nome do depósito ligado à origem atual, quando há. */
  readonly deposito: string | null;
  /** O nome da origem, quando há regra de preço ativa para ela. */
  readonly regraDaOrigem: string | null;
  readonly cabecalhoOculto: boolean;
  readonly travado: boolean;
  readonly aoAlterarQuantidade: (produtoId: string, delta: number) => void;
  readonly aoLimpar: () => void;
  /** O fechamento (descontos, pagamento, resumo e finalizar), só com itens. */
  readonly fechamento: ReactNode;
}

export function CarrinhoDaVenda({
  itens,
  quantidadeTotal,
  deposito,
  regraDaOrigem,
  cabecalhoOculto,
  travado,
  aoAlterarQuantidade,
  aoLimpar,
  fechamento,
}: PropsDoCarrinhoDaVenda) {
  return (
    <div className={css.carrinho}>
      <div className={classes(css.cabecalho, cabecalhoOculto && css.oculto)}>
        <div className={css.titulo}>
          <ShoppingBag size={20} color="var(--primary)" aria-hidden="true" />
          <h2>{t('pdv.carrinho.titulo')}</h2>
          {quantidadeTotal > 0 && <span className="badge badge-primary">{quantidadeTotal}</span>}
          {deposito !== null && (
            <span
              className={classes(css.etiqueta, css.deposito)}
              title={t('pdv.carrinho.depositoTitulo', { nome: deposito })}
            >
              <Warehouse size={12} aria-hidden="true" />
              {deposito}
            </span>
          )}
          {regraDaOrigem !== null && (
            <span
              className={classes(css.etiqueta, css.regra)}
              title={t('pdv.carrinho.regraTitulo', { nome: regraDaOrigem })}
            >
              <Sliders size={12} aria-hidden="true" />
              {t('pdv.carrinho.regraAtiva')}
            </span>
          )}
        </div>
        {itens.length > 0 && (
          <button type="button" className={css.limpar} onClick={aoLimpar} disabled={travado}>
            <Trash2 size={14} aria-hidden="true" /> {t('pdv.carrinho.limpar')}
          </button>
        )}
      </div>

      <div className={css.lista}>
        {itens.length === 0 ? (
          <div className={css.vazio}>
            <ShoppingBag size={48} strokeWidth={1.2} className={css.iconeDoVazio} aria-hidden="true" />
            <p className={css.tituloDoVazio}>{t('pdv.carrinho.vazio')}</p>
            <p className={css.textoDoVazio}>{t('pdv.carrinho.vazioTexto')}</p>
          </div>
        ) : (
          itens.map((item) => (
            <div key={item.produtoId} className={css.item}>
              <div className={css.dadosDoItem}>
                <div className={css.nomeDoItem}>{item.nome}</div>
                <div className={css.precoDoItem}>
                  {t('pdv.carrinho.cada', { preco: reaisV1(item.preco.precoUnitarioCentavos) })}
                </div>
              </div>
              <div className={css.quantidade}>
                <button
                  type="button"
                  className={css.botaoDeQuantidade}
                  aria-label={t('pdv.carrinho.menos', { nome: item.nome })}
                  disabled={travado}
                  onClick={() => aoAlterarQuantidade(item.produtoId, -1)}
                >
                  <Minus size={14} aria-hidden="true" />
                </button>
                <span className={css.numero}>{item.quantidade}</span>
                <button
                  type="button"
                  className={css.botaoDeQuantidade}
                  aria-label={t('pdv.carrinho.mais', { nome: item.nome })}
                  disabled={travado}
                  onClick={() => aoAlterarQuantidade(item.produtoId, 1)}
                >
                  <Plus size={14} aria-hidden="true" />
                </button>
              </div>
              <div className={css.subtotalDoItem}>{reaisV1(subtotalDoItem(item))}</div>
            </div>
          ))
        )}
      </div>

      {itens.length > 0 && <div className={css.fechamento}>{fechamento}</div>}
    </div>
  );
}
