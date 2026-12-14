// A aba "4. Produtos Específicos" do formulário da regra (F5-T06.b; antes `RegraPrecoModal.jsx` 961-1164; REGRA-14;
// sem filtro de ativos): a busca e os filtros, e cada produto ativo com o preço original, o preço na origem e a diferença.
import { Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';

import { formatarReaisV1 } from '@plataforma/dominio/dinheiroLegado';
import { t } from '@plataforma/i18n/t';
import { classes } from '@plataforma/ui/componentes/classes';
import { CurrencyInput } from '@plataforma/ui/componentes/CurrencyInput';
import type { ListaDeTelaV1, ObjetoDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import { reaisDoTexto, type PrecosDigitados } from './formularioDaRegra';
import css from './ProdutosDaRegra.module.css';

interface Props {
  readonly produtos: ListaDeTelaV1;
  /** Em ordem de nome. */
  readonly categorias: ListaDeTelaV1;
  readonly colecoes: ListaDeTelaV1;
  readonly precos: PrecosDigitados;
  readonly personalizados: number;
  readonly aoMudar: (id: string, texto: string | null) => void;
}

const nomeDe = (o: ObjetoDeTelaV1 | undefined) => (typeof o?.['nome'] === 'string' ? o['nome'] : '');
const porNome = (a: ObjetoDeTelaV1, b: ObjetoDeTelaV1) =>
  nomeDe(a).localeCompare(nomeDe(b), 'pt-BR', { sensitivity: 'base' });

function Diferenca({ diferenca }: { readonly diferenca: number }) {
  if (diferenca > 0) return <span className={classes(css.diferenca, css.mais)}>+{formatarReaisV1(diferenca)}</span>;
  if (diferenca < 0)
    return <span className={classes(css.diferenca, css.menos)}>-{formatarReaisV1(Math.abs(diferenca))}</span>;
  return <span className={css.diferenca}>{t('precos.regra.igual')}</span>;
}

export function ProdutosDaRegra({ produtos, categorias, colecoes, precos, personalizados, aoMudar }: Props) {
  const [busca, setBusca] = useState('');
  const [categoria, setCategoria] = useState('');
  const [colecao, setColecao] = useState('');
  const [soPersonalizados, setSoPersonalizados] = useState(false);

  const filtrados = useMemo(() => {
    const termo = busca.toLowerCase().trim();
    return produtos
      .filter((p) => {
        if (p['ativo'] === false) return false;
        if (soPersonalizados && !precos[p.id]) return false;
        return (
          (!termo || nomeDe(p).toLowerCase().includes(termo)) &&
          (!categoria || p['categoriaId'] === categoria) &&
          (!colecao || p['colecaoId'] === colecao)
        );
      })
      .sort(porNome);
  }, [produtos, busca, categoria, colecao, soPersonalizados, precos]);

  return (
    <div className={css.produtos}>
      <div className={css.filtros}>
        <div className={css.busca}>
          <Search size={14} className={css.lupa} />
          <input
            type="text"
            className={css.campoDeBusca}
            aria-label={t('precos.regra.buscar')}
            placeholder={t('precos.regra.buscar')}
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </div>
        <select
          className={css.filtro}
          aria-label={t('precos.regra.todasCategorias')}
          value={categoria}
          onChange={(e) => setCategoria(e.target.value)}
        >
          <option value="">{t('precos.regra.todasCategorias')}</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {nomeDe(c)}
            </option>
          ))}
        </select>
        <select
          className={css.filtro}
          aria-label={t('precos.regra.todasColecoes')}
          value={colecao}
          onChange={(e) => setColecao(e.target.value)}
        >
          <option value="">{t('precos.regra.todasColecoes')}</option>
          {colecoes.map((c) => (
            <option key={c.id} value={c.id}>
              {nomeDe(c)}
            </option>
          ))}
        </select>
        <label className={css.personalizados}>
          <input
            type="checkbox"
            className={css.caixa}
            checked={soPersonalizados}
            onChange={(e) => setSoPersonalizados(e.target.checked)}
          />
          <span>{t('precos.regra.personalizados', { n: personalizados })}</span>
        </label>
      </div>

      <div className={css.lista}>
        {filtrados.length === 0 ? (
          <div className={css.vazio}>{t('precos.regra.semProdutos')}</div>
        ) : (
          filtrados.map((p) => {
            const texto = precos[p.id] ?? '';
            const preco = reaisDoTexto(texto);
            const personalizado = preco > 0;
            const original = Number(p['preco']) || 0;
            const nomeDaCategoria = nomeDe(categorias.find((c) => c.id === p['categoriaId']));
            const nomeDaColecao = nomeDe(colecoes.find((c) => c.id === p['colecaoId']));
            return (
              <div key={p.id} className={classes(css.produto, personalizado && css.comPreco)}>
                <div className={css.identificacao}>
                  <div className={css.nome}>{nomeDe(p)}</div>
                  <div className={css.grupos}>
                    {nomeDaCategoria && <span>{nomeDaCategoria}</span>}
                    {nomeDaCategoria && nomeDaColecao && <span>•</span>}
                    {nomeDaColecao && <span className={css.colecao}>{nomeDaColecao}</span>}
                  </div>
                </div>
                <div className={css.original}>
                  <span className={css.rotuloOriginal}>{t('precos.regra.original')}</span>
                  <span className={css.valorOriginal}>{formatarReaisV1(original)}</span>
                </div>
                <div className={css.novo}>
                  <div className={css.caixaDoPreco}>
                    <CurrencyInput
                      className={classes(css.preco, personalizado && css.precoPersonalizado)}
                      aria-label={nomeDe(p)}
                      placeholder={t('precos.regra.precoNaOrigem')}
                      texto={texto}
                      aoMudar={(novo) => aoMudar(p.id, novo)}
                    />
                  </div>
                  {personalizado && <Diferenca diferenca={preco - original} />}
                  {personalizado && (
                    <button
                      type="button"
                      className={css.limpar}
                      title={t('precos.regra.limparProduto')}
                      aria-label={t('precos.regra.limparProduto')}
                      onClick={() => aoMudar(p.id, null)}
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
