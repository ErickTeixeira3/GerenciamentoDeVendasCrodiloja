// O cartão de uma venda do histórico (F5-T04.a, F7-T06; VENHIS-10 a VENHIS-14; M11 corrigido, D-13): data, forma,
// taxa e origem; o total (com o valor sem a regra riscado só quando a regra reduziu o preço); "Editar" e "Cancelar"
// (travado durante o cancelamento, M1; só com a ação e fora do modo somente leitura, F12-T04); os itens, exibindo exclusivamente categoria, coleção e preços gravados na venda.
// Desde a F13-T06 (AF-25), lê a `VendaListada` (centavos), e mostra os valores em reais como antes (D-81).
import { Edit2, Trash2 } from 'lucide-react';
import { memo } from 'react';

import { rotuloDaForma, type FormasDePagamento } from '@modulos/pagamentos/publico/dominio';
import { formatarMomentoDaVenda } from '@plataforma/dominio/datas';
import { centavos } from '@plataforma/dominio/dinheiro';
import { formatarCentavosV1 } from '@plataforma/dominio/dinheiroLegado';
import { acaoDoItem, t } from '@plataforma/i18n/t';
import { diferencaGravadaDaVenda, diferencaGravadaDoItem, type VendaListada } from '../../dominio/historicoV2';
import css from './CartaoDaVenda.module.css';

const texto = (v: unknown): string => (typeof v === 'string' ? v : '');
/** O valor gravado em centavos, como a tela sempre mostrou ("R$ 1234,56"). */
const moeda = (valor: number): string => formatarCentavosV1(centavos(Math.round(valor)));

interface Props {
  readonly venda: VendaListada;
  /** As formas registradas, para o rótulo da forma da venda (o registro montado, F14-T02.b). */
  readonly formas: FormasDePagamento;
  /** Nome de categoria/coleção pelo id gravado na venda quando o snapshot nominal não veio salvo. */
  readonly nomeDaCategoria: (id: string) => string | undefined;
  readonly nomeDaColecao: (id: string) => string | undefined;
  /** O momento de referência para "Hoje" e "Ontem". */
  readonly agora: Date;
  readonly cancelando: boolean;
  /** Sem a ação ("venda.editar" ou "venda.cancelar") ou em modo somente leitura, o botão não aparece (F12-T04). */
  readonly aoEditar?: (() => void) | undefined;
  readonly aoCancelar?: (() => void) | undefined;
}

export const CartaoDaVenda = memo(function CartaoDaVenda({
  venda,
  formas,
  nomeDaCategoria,
  nomeDaColecao,
  agora,
  cancelando,
  aoEditar,
  aoCancelar,
}: Props) {
  const forma = rotuloDaForma(texto(venda.pagamentos[0]?.forma), formas).toUpperCase();
  const taxa = venda.taxaCentavos;
  const desconto = venda.descontoCentavos;
  const diferenca = diferencaGravadaDaVenda(venda);
  const momento = formatarMomentoDaVenda(venda.registradaEm, agora);
  // O que distingue esta venda das outras, para o leitor de tela.
  const identificacao = `${momento}, ${moeda(venda.totalCentavos)}`;
  return (
    <div className={css.cartao}>
      <div className={css.topo}>
        <div className={css.dados}>
          <span className={css.momento}>{momento}</span>
          <span className="badge badge-primary">{forma || t('vendas.historico.pagamento')}</span>
          {taxa > 0 && (
            <span className={`badge ${css.seloDaTaxa}`}>{t('vendas.historico.taxa', { valor: moeda(taxa) })}</span>
          )}
          <span className={css.origem}>• {venda.origemNome || t('vendas.historico.origemPadrao')}</span>
        </div>

        <div className={css.acoes}>
          {diferenca.temDiferenca && (
            <span className={css.riscado}>{formatarCentavosV1(diferenca.totalSemRegraCentavos)}</span>
          )}
          <span className={css.total}>{moeda(venda.totalCentavos)}</span>
          {aoEditar && (
            <button
              type="button"
              className={css.editar}
              title={t('vendas.historico.editarDica')}
              aria-label={acaoDoItem(t('vendas.historico.editar'), identificacao)}
              onClick={aoEditar}
            >
              <Edit2 size={14} aria-hidden="true" />
              <span>{t('vendas.historico.editar')}</span>
            </button>
          )}
          {aoCancelar && (
            <button
              type="button"
              className={css.cancelar}
              title={t('vendas.historico.cancelarDica')}
              aria-label={acaoDoItem(t('vendas.historico.cancelar'), identificacao)}
              disabled={cancelando}
              onClick={aoCancelar}
            >
              <Trash2 size={14} aria-hidden="true" />
              <span>{t('vendas.historico.cancelar')}</span>
            </button>
          )}
        </div>
      </div>

      <div className={css.itens}>
        {venda.itens.map((item, posicao) => {
          const categoria = item.categoriaNome || (item.categoriaId ? nomeDaCategoria(item.categoriaId) : undefined);
          const colecao = item.colecaoNome || (item.colecaoId ? nomeDaColecao(item.colecaoId) : undefined);
          const doItem = diferencaGravadaDoItem(item);
          return (
            // A posição é a identidade da linha: o mesmo produto pode vir em duas linhas de uma venda antiga.
            // eslint-disable-next-line react/no-array-index-key
            <div key={posicao} className={css.item}>
              <div className={css.nomeDoItem}>
                <span className={css.quantidadeENome}>
                  <strong className={css.quantidade}>{`${item.quantidade}x`}</strong> {item.nome}
                </span>
                {categoria && <span className={css.categoria}>{categoria}</span>}
                {colecao && <span className={css.colecao}>{colecao}</span>}
              </div>
              <div className={css.valoresDoItem}>
                {doItem.temDiferenca && (
                  <span className={css.riscadoDoItem}>{formatarCentavosV1(doItem.subtotalOriginalCentavos)}</span>
                )}
                <span className={css.subtotal}>{moeda(item.subtotalCentavos)}</span>
              </div>
            </div>
          );
        })}

        {desconto > 0 && (
          <div className={css.desconto}>
            <span>{t('vendas.historico.desconto')}</span>
            <span>- {moeda(desconto)}</span>
          </div>
        )}
        {taxa > 0 && (
          <div className={css.taxa}>
            <span>{t('vendas.historico.taxaDaForma', { forma })}</span>
            <span>- {moeda(taxa)}</span>
          </div>
        )}
      </div>
    </div>
  );
});
