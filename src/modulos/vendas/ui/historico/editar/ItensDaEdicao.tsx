// Os itens da venda editada (F5-T04.b; VENEDI-05, VENEDI-06): a quantidade (mínimo 1), o preço unitário (manual), o
// subtotal e "Remover" (estorna o estoque ao salvar); "Adicionar Produto" abre a busca no catálogo.
import { Minus, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { multiplicar, reaisDeCentavos } from '@plataforma/dominio/dinheiro';
import { formatarReaisV1 } from '@plataforma/dominio/dinheiroLegado';
import { acaoDoItem, t } from '@plataforma/i18n/t';
import type { ProdutoDaTela } from '@modulos/catalogo/publico/ui/produtosDaTela';
import { AdicionarProduto } from './AdicionarProduto';
import type { EdicaoDaVenda } from './useEditarVenda';
import css from './ItensDaEdicao.module.css';

interface Props {
  readonly edicao: EdicaoDaVenda;
  readonly produtos: readonly ProdutoDaTela[];
}

export function ItensDaEdicao({ edicao, produtos }: Props) {
  const [adicionando, setAdicionando] = useState(false);
  const { itens } = edicao;
  return (
    <div>
      <div className={css.cabecalhoDosItens}>
        <div>
          <span className={css.tituloDosItens}>{t('vendas.editar.itens')}</span>
          <span className={css.contagem}>
            {t(itens.length === 1 ? 'vendas.editar.umItem' : 'vendas.editar.nItens', { n: itens.length })}
          </span>
        </div>
        <button
          type="button"
          className={css.adicionar}
          aria-expanded={adicionando}
          onClick={() => setAdicionando(!adicionando)}
        >
          <Plus size={14} aria-hidden="true" />
          {t('vendas.editar.adicionar')}
        </button>
      </div>

      {adicionando && (
        <AdicionarProduto
          produtos={produtos}
          aoEscolher={(produto) => {
            edicao.adicionar(produto);
            setAdicionando(false);
          }}
        />
      )}

      <div className={css.itens}>
        {itens.length === 0 ? (
          <div className={css.semItens}>{t('vendas.editar.nenhumItem')}</div>
        ) : (
          itens.map((item, posicao) => {
            const precoEmReais = reaisDeCentavos(item.precoUnitarioCentavos);
            return (
              // A posição é a identidade do item na edição: o mesmo produto pode vir em duas linhas de uma venda antiga.
              // eslint-disable-next-line react/no-array-index-key
              <div key={posicao} className={css.item}>
                <div className={css.linhaDoItem}>
                  <span className={css.nomeDoItem}>{item.nome}</span>
                  <button
                    type="button"
                    className={css.remover}
                    title={t('vendas.editar.removerDica')}
                    aria-label={acaoDoItem(t('vendas.editar.remover'), item.nome)}
                    onClick={() => edicao.remover(posicao)}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                    <span>{t('vendas.editar.remover')}</span>
                  </button>
                </div>

                <div className={css.controlesDoItem}>
                  <div className={css.controle}>
                    <span className={css.rotuloDoControle}>{t('vendas.editar.quantidade')}</span>
                    <div className={css.quantidade}>
                      <button
                        type="button"
                        className={css.passo}
                        aria-label={t('vendas.editar.menos', { nome: item.nome })}
                        disabled={item.quantidade <= 1}
                        onClick={() => edicao.alterarQuantidade(posicao, item.quantidade - 1)}
                      >
                        <Minus size={13} aria-hidden="true" />
                      </button>
                      <input
                        type="number"
                        min="1"
                        className={css.campoDaQuantidade}
                        aria-label={t('vendas.editar.quantidadeDe', { nome: item.nome })}
                        value={item.quantidade}
                        onChange={(e) => edicao.alterarQuantidade(posicao, Number(e.target.value))}
                      />
                      <button
                        type="button"
                        className={css.passo}
                        aria-label={t('vendas.editar.mais', { nome: item.nome })}
                        onClick={() => edicao.alterarQuantidade(posicao, item.quantidade + 1)}
                      >
                        <Plus size={13} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <label className={css.controle}>
                    <span className={css.rotuloDoControle}>{t('vendas.editar.preco')}</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      className={css.campoDoPreco}
                      value={precoEmReais}
                      onChange={(e) => edicao.alterarPreco(posicao, e.target.value)}
                    />
                  </label>

                  <div className={css.subtotalDoItem}>
                    <span className={css.rotuloDoSubtotal}>{t('vendas.editar.subtotalDoItem')}</span>
                    <span className={css.valorDoSubtotal}>
                      {formatarReaisV1(reaisDeCentavos(multiplicar(item.precoUnitarioCentavos, item.quantidade)))}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
