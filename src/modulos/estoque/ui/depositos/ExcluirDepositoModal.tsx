// Confirmação ao excluir depósito com saldo diferente de zero (F7-T07): zerar ou transferir para outro depósito.
import { AlertTriangle, X } from 'lucide-react';
import { useId, useState } from 'react';

import { t } from '@plataforma/i18n/t';
import { Modal } from '@plataforma/ui/componentes/Modal';
import type { DepositoDaTela } from '../estoque/useEstoque';
import type { OrigemDoDeposito } from './useDepositos';
import css from './ExcluirDepositoModal.module.css';

interface Props {
  readonly deposito: DepositoDaTela;
  readonly unidades: number;
  readonly outros: readonly DepositoDaTela[];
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
  const id = useId();
  const [destinoId, setDestinoId] = useState(() => outros[0]?.id ?? '');
  return (
    <Modal
      aberto
      aoFechar={aoCancelar}
      rotuloPor={`${id}-titulo`}
      classeDoFundo={css.fundo}
      classeDoPainel={css.painel}
    >
      <div className={css.topo}>
        <div className={css.tituloComIcone}>
          <AlertTriangle size={20} className={css.alerta} aria-hidden="true" />
          <h2 id={`${id}-titulo`} className={css.titulo}>
            {t('estoque.depositos.excluirTitulo')}
          </h2>
        </div>
        <button
          type="button"
          onClick={aoCancelar}
          disabled={enviando}
          className={css.fechar}
          aria-label={t('comum.fechar')}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <p className={css.resumo}>{t('estoque.depositos.excluirComSaldo', { nome: deposito.nome, n: unidades })}</p>
      {ligadas.length > 0 && (
        <p className={css.origens}>
          {t('estoque.depositos.excluirLigadasResumo', { nomes: ligadas.map((o) => o.nome).join(', ') })}
        </p>
      )}

      {outros.length > 0 && (
        <div className={css.campo}>
          <label htmlFor={`${id}-destino`} className={css.rotulo}>
            {t('estoque.depositos.transferirPara')}
          </label>
          <select
            id={`${id}-destino`}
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
        </div>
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
    </Modal>
  );
}
