// O cartão de uma venda do histórico (F5-T04.a, F7-T06; VENHIS-10 a VENHIS-14; M11 corrigido, D-13): data, forma,
// taxa e origem; o total (com o valor sem a regra riscado só quando a regra reduziu o preço); "Editar" e "Cancelar"
// (travado durante o cancelamento, M1; só com a ação e fora do modo somente leitura, F12-T04); os itens, exibindo exclusivamente categoria, coleção e preços gravados na venda.
import { Edit2, Trash2 } from 'lucide-react';
import { memo } from 'react';

import { rotuloDaForma } from '@modulos/pagamentos/publico/dominio';
import { dataDoInstante, formatarMomentoDaVenda } from '@plataforma/dominio/datas';
import { reaisDeCentavos } from '@plataforma/dominio/dinheiro';
import { formatarReaisV1 } from '@plataforma/dominio/dinheiroLegado';
import { t } from '@plataforma/i18n/t';
import type { ObjetoDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import {
  diferencaGravadaDaVenda,
  diferencaGravadaDoItem,
  type ItemDoHistorico,
  type VendaDoHistorico,
} from '../../dominio/historicoV2';
import css from './CartaoDaVenda.module.css';

type Documento = Readonly<Record<string, unknown>>;

const texto = (v: unknown): string => (typeof v === 'string' ? v : '');
const numero = (v: unknown) => Number(v) || 0;

interface Props {
  readonly venda: ObjetoDeTelaV1;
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
  nomeDaCategoria,
  nomeDaColecao,
  agora,
  cancelando,
  aoEditar,
  aoCancelar,
}: Props) {
  const forma = rotuloDaForma(texto(venda['formaPagamento'])).toUpperCase();
  const taxa = numero(venda['taxaPagamento']);
  const desconto = Number(venda['desconto']);
  const diferenca = diferencaGravadaDaVenda(venda as unknown as VendaDoHistorico);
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
          {diferenca.temDiferenca && (
            <span className={css.riscado}>{formatarReaisV1(reaisDeCentavos(diferenca.totalSemRegraCentavos))}</span>
          )}
          <span className={css.total}>{formatarReaisV1(numero(venda['valorTotal']))}</span>
          {aoEditar && (
            <button type="button" className={css.editar} title={t('vendas.historico.editarDica')} onClick={aoEditar}>
              <Edit2 size={14} aria-hidden="true" />
              <span>{t('vendas.historico.editar')}</span>
            </button>
          )}
          {aoCancelar && (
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
          )}
        </div>
      </div>

      <div className={css.itens}>
        {itens.map((item, posicao) => {
          const categoria = texto(item['categoriaNome']) || nomeDaCategoria(texto(item['categoriaId']));
          const colecao = texto(item['colecaoNome']) || nomeDaColecao(texto(item['colecaoId']));
          const doItem = diferencaGravadaDoItem(item as unknown as ItemDoHistorico);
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
                  <span className={css.riscadoDoItem}>
                    {formatarReaisV1(reaisDeCentavos(doItem.subtotalOriginalCentavos))}
                  </span>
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
});
