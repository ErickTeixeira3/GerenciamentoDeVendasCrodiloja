// Confirmação ao excluir depósito com saldo diferente de zero (F7-T07): zerar ou transferir para outro depósito.
import { AlertTriangle } from 'lucide-react';
import { useState } from 'react';

import { t } from '@plataforma/i18n/t';
import { Field } from '@plataforma/ui/componentes/Field';
import { Janela } from '@plataforma/ui/componentes/Janela';
import type { Deposito } from '../../dominio/deposito';
import type { OrigemDoDeposito } from './useDepositos';
import css from './ExcluirDepositoModal.module.css';

interface Props {
  readonly deposito: Deposito;
  readonly unidades: number;
  readonly outros: readonly Deposito[];
  readonly ligadas: readonly OrigemDoDeposito[];
  readonly enviando: boolean;
  readonly aoZerar: () => void;
  readonly aoTransferir: (destinoId: string) => void;
  readonly aoCancelar: () => void;
}

export function ExcluirDepositoModal({
  deposito,
  unidades,
  outros,
  ligadas,
  enviando,
  aoZerar,
  aoTransferir,
  aoCancelar,
}: Props) {
  const [destinoId, setDestinoId] = useState(() => outros[0]?.id ?? '');
  return (
    <Janela
      aoFechar={aoCancelar}
      icone={<AlertTriangle size={20} />}
      titulo={t('estoque.depositos.excluirTitulo')}
      fecharDesligado={enviando}
      classes={{ painel: css.painel, icone: css.alerta, titulo: css.titulo, fechar: css.fechar }}
    >
      <p className={css.resumo}>{t('estoque.depositos.excluirComSaldo', { nome: deposito.nome, n: unidades })}</p>
      {ligadas.length > 0 && (
        <p className={css.origens}>
          {t('estoque.depositos.excluirLigadasResumo', { nomes: ligadas.map((o) => o.nome).join(', ') })}
        </p>
      )}

      {outros.length > 0 && (
        <Field rotulo={t('estoque.depositos.transferirPara')} className={css.campo} classeDoRotulo={css.rotulo}>
          {(campo) => (
            <select
              {...campo}
              value={destinoId}
              onChange={(e) => setDestinoId(e.target.value)}
              disabled={enviando}
              className={css.seletor}
            >
              {outros.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nome}
                </option>
              ))}
            </select>
          )}
        </Field>
      )}

      <div className={css.acoes}>
        {outros.length > 0 && destinoId && (
          <button type="button" onClick={() => aoTransferir(destinoId)} disabled={enviando} className={css.transferir}>
            {t('estoque.depositos.transferirEExcluir')}
          </button>
        )}
        <button type="button" onClick={aoZerar} disabled={enviando} className={css.zerar}>
          {t('estoque.depositos.zerarEExcluir')}
        </button>
        <button type="button" onClick={aoCancelar} disabled={enviando} className={css.cancelar}>
          {t('catalogo.excluir.cancelar')}
        </button>
      </div>
    </Janela>
  );
}
