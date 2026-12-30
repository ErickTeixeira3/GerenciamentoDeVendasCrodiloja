// O cartão de uma regra de preço (F5-T06.a; antes `RegrasPrecoView.jsx` 481-799; REGRA-07 e REGRA-08): a origem, o
// estado, as ações, a comissão e o desconto padrão e os preços por categoria, coleção e produto (os 8 primeiros). Desde
// a F13-T04, a regra é a entidade, em centavos e bp.
import { Calendar, Edit3, Layers, Percent, ShoppingCart, Sparkles, Tag, Trash2, TrendingUp } from 'lucide-react';
import type { ReactNode } from 'react';

import { percentualDeBp, type Ajuste, type Centavos } from '@plataforma/dominio/dinheiro';
import { formatarCentavosV1 } from '@plataforma/dominio/dinheiroLegado';
import { acaoDoItem, t } from '@plataforma/i18n/t';
import { classes } from '@plataforma/ui/componentes/classes';
import type { RegraDaTela } from './regrasDaTela';
import css from './CartaoDaRegra.module.css';

const PRODUTOS_VISIVEIS = 8;

export interface NomesDosItens {
  readonly categorias: ReadonlyMap<string, string>;
  readonly colecoes: ReadonlyMap<string, string>;
  readonly produtos: ReadonlyMap<string, string>;
}

interface Props {
  readonly regra: RegraDaTela;
  readonly daOrigemAtual: boolean;
  readonly nomes: NomesDosItens;
  /** Sem as ações de escrita, os botões delas não aparecem: sem permissão ou em modo somente leitura (F12-T04). */
  readonly aoAlternar?: (() => void) | undefined;
  readonly aoEditar?: (() => void) | undefined;
  readonly aoUsarNoPdv: () => void;
  readonly aoExcluir?: (() => void) | undefined;
}

/** "10%" ou "R$ 5,00", como hoje; sem valor, `null`. */
function ajusteDescrito(ajuste: Ajuste | null): string | null {
  if (ajuste?.modo === 'percentual') return ajuste.bp ? `${percentualDeBp(ajuste.bp)}%` : null;
  if (ajuste?.modo === 'valor') return ajuste.centavos ? formatarCentavosV1(ajuste.centavos) : null;
  return null;
}

function Sobrescritas(props: {
  readonly titulo: string;
  readonly entradas: ReadonlyArray<readonly [string, Centavos]>;
  readonly icone: ReactNode;
  readonly nome: (id: string) => string;
  readonly classeDoPreco?: string | undefined;
  readonly limite?: number;
}) {
  const { titulo, entradas, icone, nome, classeDoPreco, limite = entradas.length } = props;
  if (entradas.length === 0) return null;
  return (
    <div>
      <div className={css.tituloDoGrupo}>
        {titulo} ({entradas.length})
      </div>
      <div className={css.chips}>
        {entradas.slice(0, limite).map(([id, preco]) => (
          <span key={id} className={css.chip}>
            {icone}
            <span>{nome(id)}:</span>
            <strong className={classeDoPreco ?? css.precoPrimario}>{formatarCentavosV1(preco)}</strong>
          </span>
        ))}
        {entradas.length > limite && (
          <span className={css.outros}>{t('precos.origens.outros', { n: entradas.length - limite })}</span>
        )}
      </div>
    </div>
  );
}

export function CartaoDaRegra({ regra, daOrigemAtual, nomes, aoAlternar, aoEditar, aoUsarNoPdv, aoExcluir }: Props) {
  const ligada = regra.ativo;
  const comissao = ajusteDescrito(regra.comissao);
  const desconto = ajusteDescrito(regra.descontoPadrao);

  return (
    <div className={classes(css.cartao, daOrigemAtual && css.atual, !ligada && css.pausada)}>
      <div className={css.cabecalho}>
        <div className={css.identificacao}>
          <div className={css.origem}>
            <Calendar size={15} className={css.iconePrimario} />
            <span>{regra.nomeDaOrigem}</span>
          </div>
          {daOrigemAtual && (
            <span className={classes('badge badge-primary', css.badge)}>{t('precos.origens.noPdv')}</span>
          )}
          <span className={classes(css.estado, ligada && css.estadoAtivo)}>
            <span className={css.ponto} />
            {t(ligada ? 'precos.ativa' : 'precos.pausada')}
          </span>
        </div>
        <div className={css.acoes}>
          {aoAlternar && (
            <button
              type="button"
              className={css.alternar}
              onClick={aoAlternar}
              aria-label={acaoDoItem(t(ligada ? 'precos.pausar' : 'precos.ativar'), regra.nomeDaOrigem)}
            >
              {t(ligada ? 'precos.pausar' : 'precos.ativar')}
            </button>
          )}
          {aoEditar && (
            <button
              type="button"
              className={css.editar}
              onClick={aoEditar}
              aria-label={acaoDoItem(t('precos.editar'), regra.nomeDaOrigem)}
            >
              <Edit3 size={13} /> {t('precos.editar')}
            </button>
          )}
          <button
            type="button"
            className={css.pdv}
            onClick={aoUsarNoPdv}
            aria-label={acaoDoItem(t('precos.origens.pdv'), regra.nomeDaOrigem)}
          >
            <ShoppingCart size={13} /> {t('precos.origens.pdv')}
          </button>
          {aoExcluir && (
            <button
              type="button"
              className={css.excluir}
              onClick={aoExcluir}
              aria-label={acaoDoItem(t('precos.excluir'), regra.nomeDaOrigem)}
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>

      <div className={css.padroes}>
        <div className={classes(css.padrao, comissao && css.comissao)}>
          <TrendingUp size={15} />
          <span>
            {t('precos.origens.comissao')} {comissao ? <strong>{comissao}</strong> : t('precos.origens.nenhuma')}
          </span>
        </div>
        <div className={classes(css.padrao, desconto && css.desconto)}>
          <Percent size={15} />
          <span>
            {t('precos.origens.desconto')} {desconto ? <strong>{desconto}</strong> : t('precos.origens.nenhum')}
          </span>
        </div>
      </div>

      <div className={css.sobrescritas}>
        <Sobrescritas
          titulo={t('precos.origens.categorias')}
          entradas={Object.entries(regra.precosPorCategoria)}
          icone={<Tag size={12} className={css.iconePrimario} />}
          nome={(id) => nomes.categorias.get(id) || t('precos.categoria')}
        />
        <Sobrescritas
          titulo={t('precos.origens.colecoes')}
          entradas={Object.entries(regra.precosPorColecao)}
          icone={<Layers size={12} className={css.iconeColecao} />}
          nome={(id) => nomes.colecoes.get(id) || t('precos.colecao')}
          classeDoPreco={css.precoColecao}
        />
        <Sobrescritas
          titulo={t('precos.origens.produtos')}
          entradas={Object.entries(regra.precosPorProduto)}
          icone={<Sparkles size={12} className={css.iconeProduto} />}
          nome={(id) => nomes.produtos.get(id) || t('precos.produto')}
          limite={PRODUTOS_VISIVEIS}
        />
      </div>
    </div>
  );
}
