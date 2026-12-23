// O depósito da aba Estoque e os indicadores (F5-T05.c; antes `ProdutosManager.jsx` 1337-1567; EST-01 a EST-04): o
// seletor do depósito (guardado no aparelho, M15), "Gerenciar Depósitos" e os quatro indicadores dos produtos ativos.
import { AlertCircle, AlertTriangle, Box, DollarSign, Warehouse } from 'lucide-react';
import { useId } from 'react';

import { reaisDeCentavos, type Centavos } from '@plataforma/dominio/dinheiro';
import { t } from '@plataforma/i18n/t';
import type { Deposito } from '../../dominio/deposito';
import type { EstadoDoEstoque } from './useEstoque';
import css from './AbaDeEstoque.module.css';

const reaisComMilhar = (valor: Centavos) =>
  `R$ ${reaisDeCentavos(valor).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** O valor da opção "Todos os depósitos" no `<select>`: só no HTML; a escolha de "todos" é `null` (F13-T03). */
const OPCAO_DE_TODOS = 'all';

export function SeletorDeDeposito({
  depositos,
  depositoId,
  aoEscolher,
  aoGerenciar,
}: {
  readonly depositos: readonly Deposito[];
  /** `null` = todos. */
  readonly depositoId: string | null;
  readonly aoEscolher: (id: string | null) => void;
  readonly aoGerenciar?: (() => void) | undefined;
}) {
  const id = useId();
  return (
    <div className={css.barraDoDeposito}>
      <div className={css.deposito}>
        <div className={css.iconeDoDeposito}>
          <Warehouse size={22} aria-hidden="true" />
        </div>
        <div>
          <label htmlFor={id} className={css.rotuloDoDeposito}>
            {t('estoque.deposito.rotulo')}
          </label>
          <div className={css.linhaDoSeletor}>
            <select
              id={id}
              value={depositoId ?? OPCAO_DE_TODOS}
              onChange={(e) => aoEscolher(e.target.value === OPCAO_DE_TODOS ? null : e.target.value)}
              className={css.seletor}
            >
              <option value={OPCAO_DE_TODOS}>📦 {t('estoque.deposito.todos')}</option>
              {depositos.map((d) => (
                <option key={d.id} value={d.id}>
                  🏢 {d.nome} {d.padrao ? '★' : ''}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
      {aoGerenciar && (
        <button type="button" onClick={aoGerenciar} className={css.gerenciar}>
          <Warehouse size={15} className={css.corPrimaria} aria-hidden="true" />{' '}
          {t('estoque.deposito.gerenciar', { n: depositos.length })}
        </button>
      )}
    </div>
  );
}

export function IndicadoresDoEstoque({ indicadores: k }: { readonly indicadores: EstadoDoEstoque['indicadores'] }) {
  const negativos = k.negativos > 0;
  return (
    <div className={css.indicadores}>
      <div className={css.indicador}>
        <div className={`${css.iconeDoIndicador} ${css.iconeTotal}`}>
          <Box size={22} aria-hidden="true" />
        </div>
        <div>
          <div className={css.rotuloDoIndicador}>{t('estoque.kpi.total')}</div>
          <div className={css.valorDoIndicador}>
            {k.unidades} <span className={css.unidade}>{t('estoque.kpi.unidades')}</span>
          </div>
        </div>
      </div>
      <div className={css.indicador}>
        <div className={`${css.iconeDoIndicador} ${css.iconeValor}`}>
          <DollarSign size={22} aria-hidden="true" />
        </div>
        <div>
          <div className={css.rotuloDoIndicador}>{t('estoque.kpi.valor')}</div>
          <div className={css.valorEmEstoque}>{reaisComMilhar(k.valorEmCentavos)}</div>
          <div className={css.notaDoIndicador}>{t('estoque.kpi.valorNota')}</div>
        </div>
      </div>
      <div className={`${css.indicador} ${negativos ? css.indicadorNegativo : ''}`}>
        <div className={`${css.iconeDoIndicador} ${negativos ? css.iconeNegativo : css.iconeNeutro}`}>
          <AlertTriangle size={22} aria-hidden="true" />
        </div>
        <div>
          <div className={`${css.rotuloDoIndicador} ${negativos ? css.perigo : ''}`}>{t('estoque.kpi.negativo')}</div>
          <div className={`${css.valorDoIndicador} ${negativos ? css.perigo : ''}`}>
            {k.negativos}{' '}
            <span className={css.unidade}>{t(k.negativos === 1 ? 'estoque.kpi.produto' : 'estoque.kpi.produtos')}</span>
          </div>
        </div>
      </div>
      <div className={css.indicador}>
        <div className={`${css.iconeDoIndicador} ${css.iconeZerado}`}>
          <AlertCircle size={22} aria-hidden="true" />
        </div>
        <div>
          <div className={css.rotuloDoIndicador}>{t('estoque.kpi.zerados')}</div>
          <div className={css.valorDoIndicador}>
            {k.zerados}{' '}
            <span className={css.unidade}>{t(k.zerados === 1 ? 'estoque.kpi.item' : 'estoque.kpi.itens')}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
