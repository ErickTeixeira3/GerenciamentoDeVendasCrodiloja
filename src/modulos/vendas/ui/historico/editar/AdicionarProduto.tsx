// A busca de um produto do catálogo para entrar na venda editada (F5-T04.b; VENEDI-06): até 15 resultados
// pelo nome; o produto entra pelo preço de tabela (M19). O campo recebe o foco ao abrir, como o `autoFocus` de antes.
// Desde a F13-T06 (AF-25), os produtos da sessão (`ProdutoDaTela`: o produto com o estoque dos depósitos).
import { Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

import type { ProdutoDaTela } from '@modulos/catalogo/publico/ui/produtosDaTela';
import { formatarCentavosV1 } from '@plataforma/dominio/dinheiroLegado';
import { t } from '@plataforma/i18n/t';
import css from './AdicionarProduto.module.css';

const LIMITE = 15;

interface Props {
  readonly produtos: readonly ProdutoDaTela[];
  readonly aoEscolher: (produto: ProdutoDaTela) => void;
}

export function AdicionarProduto({ produtos, aoEscolher }: Props) {
  const [busca, setBusca] = useState('');
  const campo = useRef<HTMLInputElement>(null);
  useEffect(() => campo.current?.focus(), []);

  const encontrados = useMemo(() => {
    const termo = busca.toLowerCase().trim();
    const lista = termo ? produtos.filter((p) => p.nome.toLowerCase().includes(termo)) : produtos;
    return lista.slice(0, LIMITE);
  }, [produtos, busca]);

  return (
    <div className={css.busca}>
      <div className={css.campoDaBusca}>
        <Search size={15} aria-hidden="true" className={css.lupa} />
        <input
          ref={campo}
          type="text"
          className={css.textoDaBusca}
          placeholder={t('vendas.editar.buscar')}
          aria-label={t('vendas.editar.buscar')}
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
        {busca && (
          <button
            type="button"
            className={css.limparBusca}
            aria-label={t('comum.busca.limpar')}
            onClick={() => setBusca('')}
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className={css.resultados}>
        {encontrados.length === 0 ? (
          <div className={css.nenhumProduto}>{t('vendas.editar.nenhumProduto')}</div>
        ) : (
          encontrados.map((produto) => (
            <button key={produto.id} type="button" className={css.resultado} onClick={() => aoEscolher(produto)}>
              <span className={css.nomeDoResultado}>
                {produto.nome}
                {!produto.ativo && <span className={css.inativo}>{t('catalogo.produto.inativo')}</span>}
              </span>
              <span className={css.dadosDoResultado}>
                <span className={css.estoqueDoResultado}>{t('vendas.editar.estoque', { n: produto.estoque })}</span>
                <span className={css.precoDoResultado}>{formatarCentavosV1(produto.precoCentavos)}</span>
              </span>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
