// O cartão de uma venda do histórico (F5-T04.a; VENHIS-10 a VENHIS-14): data, forma, taxa e origem; o total (com o
// valor sem a regra da origem riscado); "Editar" e "Cancelar" (travado durante o cancelamento, M1); os itens, com a
// categoria e a coleção atuais do produto (M11, como hoje), o desconto e a taxa.
import { Edit2, Trash2 } from 'lucide-react';

import { dataDoInstante, formatarMomentoDaVenda } from '@plataforma/dominio/datas';
import { formatarReaisV1 } from '@plataforma/dominio/dinheiroLegado';
import { t } from '@plataforma/i18n/t';
import type { ObjetoDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import { diferencaDaVendaV1, diferencaDoItemV1, type ContextoDaRegraV1 } from './diferencaDaRegraV1';
import css from './CartaoDaVenda.module.css';

type Documento = Readonly<Record<string, unknown>>;

const texto = (v: unknown): string => (typeof v === 'string' ? v : '');
const numero = (v: unknown) => Number(v) || 0;

interface Props {
  readonly venda: ObjetoDeTelaV1;
  readonly contexto: ContextoDaRegraV1;
  /** O nome da categoria e o da coleção pelo id. */
  readonly nomeDaCategoria: (id: string) => string | undefined;
  readonly nomeDaColecao: (id: string) => string | undefined;
  /** O momento de referência para "Hoje" e "Ontem". */
  readonly agora: Date;
  readonly cancelando: boolean;
  readonly aoEditar: () => void;
  readonly aoCancelar: () => void;
}

export function CartaoDaVenda({
  venda,
  contexto,
  nomeDaCategoria,
  nomeDaColecao,
  agora,
  cancelando,
  aoEditar,
  aoCancelar,
}: Props) {
  const forma = texto(venda['formaPagamento']).toUpperCase();
  const taxa = numero(venda['taxaPagamento']);
  const desconto = Number(venda['desconto']);
  const diferenca = diferencaDaVendaV1(venda, contexto);
  const itens = Array.isArray(venda['itens']) ? (venda['itens'] as Documento[]) : [];
  return (
    <div className={css.cartao}>
      <div className={css.topo}>
        <div className={css.dados}>
          <span className={css.momento}>{formatarMomentoDaVenda(dataDoInstante(venda['criadoEm']), agora)}</span>
          <span className="badge badge-primary">{forma || t('vendas.historico.pagamento')}</span>
          {taxa > 0 && (
            <span className={`badge ${css.seloDaTaxa}`}>
              {t('vendas.historico.taxa', { valor: formatarReaisV1(taxa) })}
            </span>
          )}
          <span className={css.origem}>
            • {texto(venda['origemNome']) || texto(venda['eventoNome']) || t('vendas.historico.origemPadrao')}
          </span>
        </div>

        <div className={css.acoes}>
          {diferenca.temDiferenca && <span className={css.riscado}>{formatarReaisV1(diferenca.totalSemRegra)}</span>}
          <span className={css.total}>{formatarReaisV1(numero(venda['valorTotal']))}</span>
          <button type="button" className={css.editar} title={t('vendas.historico.editarDica')} onClick={aoEditar}>
            <Edit2 size={14} aria-hidden="true" />
            <span>{t('vendas.historico.editar')}</span>
          </button>
          <button
            type="button"
            className={css.cancelar}
            title={t('vendas.historico.cancelarDica')}
            disabled={cancelando}
            onClick={aoCancelar}
          >
            <Trash2 size={14} aria-hidden="true" />
            <span>{t('vendas.historico.cancelar')}</span>
          </button>
        </div>
      </div>

      <div className={css.itens}>
        {itens.map((item, posicao) => {
          const produto = contexto.produtos.get(texto(item['produtoId']));
          const categoria = nomeDaCategoria(texto(produto?.['categoriaId']) || texto(item['categoriaId']));
          const colecao = nomeDaColecao(texto(produto?.['colecaoId']) || texto(item['colecaoId']));
          const doItem = diferencaDoItemV1(item, venda, contexto);
          return (
            // A posição é a identidade da linha: o mesmo produto pode vir em duas linhas de uma venda antiga.
            // eslint-disable-next-line react/no-array-index-key
            <div key={posicao} className={css.item}>
              <div className={css.nomeDoItem}>
                <span className={css.quantidadeENome}>
                  <strong className={css.quantidade}>{`${String(item['quantidade'] ?? '')}x`}</strong>{' '}
                  {texto(item['nome'])}
                </span>
                {categoria && <span className={css.categoria}>{categoria}</span>}
                {colecao && <span className={css.colecao}>{colecao}</span>}
              </div>
              <div className={css.valoresDoItem}>
                {doItem.temDiferenca && (
                  <span className={css.riscadoDoItem}>{formatarReaisV1(doItem.subtotalOriginal)}</span>
                )}
                <span className={css.subtotal}>{formatarReaisV1(numero(item['subtotal']))}</span>
              </div>
            </div>
          );
        })}

        {desconto > 0 && (
          <div className={css.desconto}>
            <span>{t('vendas.historico.desconto')}</span>
            <span>- {formatarReaisV1(desconto)}</span>
          </div>
        )}
        {taxa > 0 && (
          <div className={css.taxa}>
            <span>{t('vendas.historico.taxaDaForma', { forma })}</span>
            <span>- {formatarReaisV1(taxa)}</span>
          </div>
        )}
      </div>
    </div>
  );
}
