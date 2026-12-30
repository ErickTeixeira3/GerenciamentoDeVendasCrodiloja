// O card de um produto no catálogo do PDV (F5-T03.a; antes `PDVView.jsx` 1321-1673; PDVCAT-10 a PDVCAT-15).
// Tocar no card põe uma unidade no carrinho; o "+" é o botão do teclado para o mesmo. Com o
// produto no carrinho: borda destacada, a quantidade no canto e o "−", que tira uma unidade. A foto abre ampliada
// (sem foto, o quadrado também põe no carrinho). Com preço de regra, o de tabela aparece riscado.
import { Image as IconeDeImagem, Minus, Plus } from 'lucide-react';
import { memo } from 'react';

import { reaisDeCentavos, type Centavos } from '@plataforma/dominio/dinheiro';
import { formatarReaisV1 } from '@plataforma/dominio/dinheiroLegado';
import { acaoDoItem, t } from '@plataforma/i18n/t';
import { classes } from '@plataforma/ui/componentes/classes';
import css from './CardDoProduto.module.css';

export interface ProdutoDoCard {
  readonly id: string;
  readonly nome: string;
  readonly foto: string | null;
  readonly precoCentavos: Centavos;
  readonly precoTabelaCentavos: Centavos;
}

interface Props {
  readonly produto: ProdutoDoCard;
  readonly quantidade: number;
  readonly aoAdicionar: () => void;
  readonly aoRemoverUm: () => void;
  readonly aoVerFoto: () => void;
}

const preco = (valor: Centavos) => formatarReaisV1(reaisDeCentavos(valor));

export const CardDoProduto = memo(function CardDoProduto({
  produto,
  quantidade,
  aoAdicionar,
  aoRemoverUm,
  aoVerFoto,
}: Props) {
  const noCarrinho = quantidade > 0;
  const { nome, foto } = produto;
  return (
    <div role="presentation" className={classes(css.card, noCarrinho && css.noCarrinho)} onClick={aoAdicionar}>
      {noCarrinho && (
        <div className={css.quantidade} aria-hidden="true">
          {quantidade}
        </div>
      )}

      <div className={css.topo}>
        <div className={css.nome} title={nome}>
          {nome}
        </div>
      </div>

      <div className={css.base}>
        {foto ? (
          <button
            type="button"
            className={classes(css.foto, css.comFoto)}
            title={t('pdv.catalogo.verFoto')}
            aria-label={acaoDoItem(t('pdv.catalogo.verFoto'), nome)}
            onClick={(e) => {
              e.stopPropagation();
              aoVerFoto();
            }}
          >
            <img src={foto} alt={nome} className={css.imagem} loading="lazy" decoding="async" />
          </button>
        ) : (
          <div className={css.foto}>
            <IconeDeImagem size={22} color="var(--text-muted)" className={css.semFoto} aria-hidden="true" />
          </div>
        )}

        <div className={css.direita}>
          <div className={css.botoes}>
            {noCarrinho && (
              <button
                type="button"
                className={css.menos}
                title={t('pdv.catalogo.removerUm')}
                aria-label={acaoDoItem(t('pdv.catalogo.removerUm'), nome)}
                onClick={(e) => {
                  e.stopPropagation();
                  aoRemoverUm();
                }}
                onMouseDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
              >
                <Minus size={14} aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              className={classes(css.mais, noCarrinho && css.maisAtivo)}
              aria-label={t('pdv.catalogo.adicionarUm', { nome })}
            >
              <Plus size={15} aria-hidden="true" />
            </button>
          </div>

          <div className={css.precos}>
            {produto.precoCentavos !== produto.precoTabelaCentavos && (
              <span className={css.precoDeTabela}>{preco(produto.precoTabelaCentavos)}</span>
            )}
            <div className={css.preco}>{preco(produto.precoCentavos)}</div>
          </div>
        </div>
      </div>
    </div>
  );
});
