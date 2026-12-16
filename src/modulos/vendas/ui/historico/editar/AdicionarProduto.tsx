// A busca de um produto do catálogo para entrar na venda editada (F5-T04.b; VENEDI-06): até 15 resultados
// pelo nome; o produto entra pelo preço de tabela (M19). O campo recebe o foco ao abrir, como o `autoFocus` de antes.
import { Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

import { formatarReaisV1 } from '@plataforma/dominio/dinheiroLegado';
import { t } from '@plataforma/i18n/t';
import type { ListaDeTelaV1, ObjetoDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import css from './AdicionarProduto.module.css';

const LIMITE = 15;

interface Props {
  readonly produtos: ListaDeTelaV1;
  readonly aoEscolher: (produto: ObjetoDeTelaV1) => void;
}

const nomeDe = (produto: ObjetoDeTelaV1): string => (typeof produto['nome'] === 'string' ? produto['nome'] : '');

export function AdicionarProduto({ produtos, aoEscolher }: Props) {
  const [busca, setBusca] = useState('');
  const campo = useRef<HTMLInputElement>(null);
  useEffect(() => campo.current?.focus(), []);

  const encontrados = useMemo(() => {
    const termo = busca.toLowerCase().trim();
    const lista = termo ? produtos.filter((p) => nomeDe(p).toLowerCase().includes(termo)) : produtos;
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
                {nomeDe(produto)}
                {produto['ativo'] === false && <span className={css.inativo}>{t('catalogo.produto.inativo')}</span>}
              </span>
              <span className={css.dadosDoResultado}>
                <span className={css.estoqueDoResultado}>
                  {t('vendas.editar.estoque', { n: Number(produto['estoque']) || 0 })}
                </span>
                <span className={css.precoDoResultado}>{formatarReaisV1(Number(produto['preco']) || 0)}</span>
              </span>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
