// Os chips de categoria do PDV (F5-T03.a; antes `PDVView.jsx` 310-320 e 1150-1320; PDVCAT-03, PDVCAT-04, PDVCAT-05).
// "Todos" limpa a escolha; cada categoria entra e sai da escolha (várias ao mesmo tempo), com a quantidade de produtos
// ativos e, no título, as vendas dos últimos 6 meses. Numa linha que rola para o lado, ou em grade com "Ver todas".
import { Check, ChevronDown, ChevronUp } from 'lucide-react';

import { t } from '@plataforma/i18n/t';
import { classes } from '@plataforma/ui/componentes/classes';
import css from './FiltroDeCategorias.module.css';

export interface CategoriaDoFiltro {
  readonly id: string;
  readonly nome: string;
  /** Produtos ativos da categoria. */
  readonly produtos: number;
  /** Unidades vendidas nos últimos 6 meses. */
  readonly vendidas: number;
}

interface Props {
  readonly categorias: readonly CategoriaDoFiltro[];
  readonly totalDeProdutos: number;
  readonly escolhidas: readonly string[];
  readonly aoAlternar: (id: string) => void;
  readonly aoLimpar: () => void;
  readonly expandido: boolean;
  readonly aoExpandir: (expandido: boolean) => void;
}

const tituloDoChip = ({ nome, vendidas }: CategoriaDoFiltro) =>
  vendidas > 0
    ? t('pdv.catalogo.categoria.vendidas', { nome, vendidas })
    : t('pdv.catalogo.categoria.semVendas', { nome });

export function FiltroDeCategorias({
  categorias,
  totalDeProdutos,
  escolhidas,
  aoAlternar,
  aoLimpar,
  expandido,
  aoExpandir,
}: Props) {
  const todos = escolhidas.length === 0;
  return (
    <div className={classes(css.filtro, expandido && css.expandido)}>
      <fieldset className={css.chips} aria-label={t('pdv.catalogo.categorias')}>
        <button
          type="button"
          className={classes(css.chip, todos && css.escolhido)}
          aria-pressed={todos}
          onClick={aoLimpar}
        >
          {t('pdv.catalogo.todos', { total: totalDeProdutos })}
        </button>
        {categorias.map((categoria) => {
          const escolhida = escolhidas.includes(categoria.id);
          return (
            <button
              key={categoria.id}
              type="button"
              className={classes(css.chip, css.chipDaCategoria, escolhida && css.escolhido)}
              aria-pressed={escolhida}
              title={tituloDoChip(categoria)}
              onClick={() => aoAlternar(categoria.id)}
            >
              {escolhida && <Check size={14} aria-hidden="true" />}
              <span>{categoria.nome}</span>
              <span className={css.contagem}>({categoria.produtos})</span>
            </button>
          );
        })}
      </fieldset>

      <button
        type="button"
        className={classes(css.expandir, expandido && css.expandirAtivo)}
        aria-expanded={expandido}
        title={t(expandido ? 'pdv.catalogo.recolherTitulo' : 'pdv.catalogo.verTodasTitulo')}
        onClick={() => aoExpandir(!expandido)}
      >
        {expandido ? <ChevronUp size={15} aria-hidden="true" /> : <ChevronDown size={15} aria-hidden="true" />}
        <span>{t(expandido ? 'pdv.catalogo.recolher' : 'pdv.catalogo.verTodas')}</span>
      </button>
    </div>
  );
}
