// O vínculo das origens aos depósitos (F5-T05.e; antes `DepositosModal.jsx` 354-481): cada origem com o depósito de
// onde as vendas dela baixam (vazio = o padrão).
import { Calendar } from 'lucide-react';

import { t } from '@plataforma/i18n/t';
import type { DepositoDaTela } from '../estoque/useEstoque';
import type { GestaoDosDepositos, OrigemDoDeposito } from './useDepositos';
import css from './DepositosModal.module.css';

export interface PropsDoVinculo {
  readonly gestao: GestaoDosDepositos;
  readonly origens: readonly OrigemDoDeposito[];
  readonly depositos: readonly DepositoDaTela[];
  readonly ordenados: readonly DepositoDaTela[];
}

export function VinculoDasOrigens({ gestao: g, origens, depositos, ordenados }: PropsDoVinculo) {
  return (
    <div className={css.vinculo}>
      <div className={css.cabecalhoDoVinculo}>
        <div>
          <div className={css.tituloDaSecaoSemMargem}>
            <Calendar size={16} className={css.corDestaque} aria-hidden="true" />
            <h3 className={css.subtituloDaSecao}>{t('estoque.depositos.vinculo')}</h3>
          </div>
          <p className={css.explicacao}>{t('estoque.depositos.vinculoExplicacao')}</p>
        </div>
      </div>

      {origens.length === 0 ? (
        <div className={css.semOrigens}>{t('estoque.depositos.semOrigens')}</div>
      ) : depositos.length === 0 ? (
        <div className={css.semDepositos}>{t('estoque.depositos.semDepositos')}</div>
      ) : (
        <div className={css.origens}>
          {origens.map((o) => {
            const ligado = depositos.find((d) => d.id === o.depositoId);
            return (
              <div key={o.id} className={`${css.origem} ${ligado ? css.origemLigada : ''}`}>
                <div className={css.dadosDaOrigem}>
                  <div className={`${css.iconeDaOrigem} ${ligado ? css.iconeLigado : ''}`}>
                    <Calendar size={14} aria-hidden="true" />
                  </div>
                  <div>
                    <div className={css.nomeDaOrigem}>{o.nome}</div>
                    <div className={css.situacaoDaOrigem}>
                      {ligado ? (
                        <span className={css.consome}>{t('estoque.depositos.consome', { nome: ligado.nome })}</span>
                      ) : (
                        <span>{t('estoque.depositos.semFixo')}</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className={css.escolhaDaOrigem}>
                  <span className={css.rotuloDoSeletor}>{t('estoque.depositos.deposito')}</span>
                  <select
                    aria-label={t('estoque.depositos.depositoDe', { nome: o.nome })}
                    value={o.depositoId}
                    onChange={(e) => void g.vincular(o, e.target.value)}
                    className={css.seletor}
                  >
                    <option value="">{t('estoque.depositos.opcaoPadrao')}</option>
                    {ordenados.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.nome} {d.padrao ? '★' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
