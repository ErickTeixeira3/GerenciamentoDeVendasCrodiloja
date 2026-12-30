// O cartão do produto na lista (F5-T05.b; antes `ProdutosManager.jsx` 755-983; PROD-*): categoria, coleção, situação,
// lucro, foto (ampliada ao toque), nome, estoque, preços, a chave de ativar e os botões de editar e excluir.
import { Edit3, Image as ImageIcon, Layers, Trash2 } from 'lucide-react';
import { memo } from 'react';

import { ZERO } from '@plataforma/dominio/dinheiro';
import { formatarCentavosV1 } from '@plataforma/dominio/dinheiroLegado';
import { acaoDoItem, t } from '@plataforma/i18n/t';
import { Slot } from '@plataforma/ui/layout/Slots';
import { usePodeOpcional } from '@plataforma/ui/sessao/useSessao';
import { PermissaoGate } from '@plataforma/ui/sessao/PermissaoGate';
import type { ProdutoDaTela } from './produtoDaTela';
import css from './CartaoDoProduto.module.css';

export interface PropsDoCartao {
  readonly produto: ProdutoDaTela;
  readonly categoria: string;
  readonly colecao: string | undefined;
  readonly aoAlternar: (produto: ProdutoDaTela) => void;
  readonly aoEditar: (produto: ProdutoDaTela) => void;
  readonly aoExcluir: (produto: ProdutoDaTela) => void;
  readonly aoAmpliarFoto: (foto: { id?: string; url: string; nome: string }) => void;
}

/** O lucro em % sobre o preço de venda, arredondado, como hoje (só com preço e custo), das quantias em centavos. */
const lucroDe = ({ precoCentavos: preco, custoCentavos: custo }: ProdutoDaTela) =>
  preco > 0 && custo !== null && custo > 0 ? (((preco - custo) / preco) * 100).toFixed(0) : null;

export const CartaoDoProduto = memo(function CartaoDoProduto({
  produto: p,
  categoria,
  colecao,
  aoAlternar,
  aoEditar,
  aoExcluir,
  aoAmpliarFoto,
}: PropsDoCartao) {
  const veCusto = usePodeOpcional('custo.ver');
  const inativo = !p.ativo;
  const negativo = p.estoque < 0;
  const lucro = veCusto ? lucroDe(p) : null;
  return (
    <div
      className={`${css.cartao} ${negativo ? css.negativo : inativo ? css.inativo : ''} ${inativo ? css.apagado : ''}`}
    >
      <div>
        <div className={css.topo}>
          <div className={css.etiquetas}>
            <span className="badge badge-primary">{categoria}</span>
            {colecao && (
              <span className={`badge ${css.colecao}`}>
                <Layers size={11} aria-hidden="true" /> {colecao}
              </span>
            )}
            <span className={inativo ? css.situacaoInativo : css.situacaoAtivo}>
              {t(inativo ? 'catalogo.produto.inativo' : 'catalogo.produto.ativo')}
            </span>
          </div>
          {lucro && <span className={css.lucro}>{t('catalogo.produto.lucro', { lucro })}</span>}
        </div>

        <div className={css.identificacao}>
          {p.fotoUrl || p.temFoto ? (
            <button
              type="button"
              className={`${css.foto} ${css.fotoClicavel}`}
              title={t('catalogo.produto.verFoto')}
              aria-label={acaoDoItem(t('catalogo.produto.verFoto'), p.nome)}
              onClick={() => aoAmpliarFoto({ id: p.id, url: p.fotoUrl ?? '', nome: p.nome })}
            >
              {p.fotoUrl ? (
                <img src={p.fotoUrl} alt={p.nome} loading="lazy" decoding="async" />
              ) : (
                <ImageIcon size={18} className={css.semFoto} aria-hidden="true" />
              )}
            </button>
          ) : (
            <div className={css.foto}>
              <ImageIcon size={18} className={css.semFoto} aria-hidden="true" />
            </div>
          )}
          <div className={css.nome}>{p.nome}</div>
        </div>

        <Slot nome="catalogo.produto.card" dados={{ produto: p }} />
      </div>

      <div className={css.rodape}>
        <div>
          <div className={css.rotuloDoPreco}>{t('catalogo.produto.precoVenda')}</div>
          <div className={css.preco}>{formatarCentavosV1(p.precoCentavos)}</div>
        </div>
        {veCusto && (
          <div>
            <div className={css.rotuloDoPreco}>{t('catalogo.produto.custo')}</div>
            <div className={css.custo}>{formatarCentavosV1(p.custoCentavos ?? ZERO)}</div>
          </div>
        )}
        <PermissaoGate acao="catalogo.editar" escrita>
          <div className={css.acoes}>
            <button
              type="button"
              onClick={() => aoAlternar(p)}
              title={t(inativo ? 'catalogo.produto.ativar' : 'catalogo.produto.inativar')}
              aria-label={acaoDoItem(t(inativo ? 'catalogo.produto.ativar' : 'catalogo.produto.inativar'), p.nome)}
              className={css.chave}
            >
              <span className={`${css.trilho} ${inativo ? '' : css.trilhoLigado}`}>
                <span className={`${css.botaoDaChave} ${inativo ? '' : css.botaoLigado}`} />
              </span>
            </button>
            <button
              type="button"
              onClick={() => aoEditar(p)}
              title={t('catalogo.produto.editar')}
              aria-label={acaoDoItem(t('catalogo.produto.editar'), p.nome)}
              className={css.editar}
            >
              <Edit3 size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => aoExcluir(p)}
              title={t('catalogo.produto.excluir')}
              aria-label={acaoDoItem(t('catalogo.produto.excluir'), p.nome)}
              className={css.excluir}
            >
              <Trash2 size={15} aria-hidden="true" />
            </button>
          </div>
        </PermissaoGate>
      </div>
    </div>
  );
});
