// Uma origem na lista do modal (F5-T07; antes `EventosModal.jsx` 196-343; ORIG-02 a ORIG-05). Clicar na linha
// escolhe a origem e fecha o modal; o nome é um botão, para a mesma escolha pelo teclado. O depósito da linha grava
// na hora e não escolhe a origem. Renomear troca a linha pelo campo com ✓ e X.
import { Check, CheckCircle2, Edit3, Trash2, Warehouse, X } from 'lucide-react';
import { useEffect, useRef, type MouseEvent } from 'react';

import { acaoDoItem, t } from '@plataforma/i18n/t';
import { classes } from '@plataforma/ui/componentes/classes';
import type { DepositoDaLista, OrigemDaLista } from './listas';
import css from './OrigensModal.module.css';

interface Props {
  readonly origem: OrigemDaLista;
  readonly depositos: readonly DepositoDaLista[];
  readonly selecionada: boolean;
  /** O nome em edição, quando esta linha está sendo renomeada. */
  readonly nomeEmEdicao: string | null;
  readonly aoEscolher: () => void;
  readonly aoComecarRenomeacao: () => void;
  readonly aoDigitarNome: (nome: string) => void;
  readonly aoSalvarNome: () => void;
  readonly aoCancelarRenomeacao: () => void;
  readonly aoTrocarDeposito: (depositoId: string) => void;
  readonly aoExcluir: () => void;
}

export function OrigemLinha({
  origem,
  depositos,
  selecionada,
  nomeEmEdicao,
  aoEscolher,
  aoComecarRenomeacao,
  aoDigitarNome,
  aoSalvarNome,
  aoCancelarRenomeacao,
  aoTrocarDeposito,
  aoExcluir,
}: Props) {
  const editando = nomeEmEdicao !== null;
  const campo = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (editando) campo.current?.focus();
  }, [editando]);

  const clicarNaLinha = (evento: MouseEvent<HTMLDivElement>) => {
    if (editando) return;
    if (evento.target instanceof Element && evento.target.closest(`.${css.depositoDaLinha}`)) return;
    aoEscolher();
  };
  const vinculado = depositos.some((d) => d.id === origem.depositoId);

  return (
    <div
      role="presentation"
      className={classes(css.linha, selecionada && css.selecionada, editando && css.editando)}
      onClick={clicarNaLinha}
    >
      {editando ? (
        <div className={css.renomeacao}>
          <input
            ref={campo}
            type="text"
            className={css.campoDoNome}
            aria-label={t('origens.modal.novoNome', { nome: origem.nome })}
            value={nomeEmEdicao}
            onChange={(e) => aoDigitarNome(e.target.value)}
          />
          <button
            type="button"
            className={css.salvarNome}
            aria-label={t('origens.modal.salvarNome')}
            onClick={aoSalvarNome}
          >
            <Check size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={css.cancelarNome}
            aria-label={t('origens.modal.cancelarNome')}
            onClick={aoCancelarRenomeacao}
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      ) : (
        <>
          <div className={css.info}>
            {selecionada && <CheckCircle2 size={16} color="var(--primary)" className={css.marca} aria-hidden="true" />}
            <div className={css.coluna}>
              <button type="button" className={css.nome} aria-current={selecionada || undefined}>
                {origem.nome}
              </button>
              {depositos.length > 0 && (
                <div className={css.depositoDaLinha}>
                  <Warehouse size={11} color="var(--text-muted)" aria-hidden="true" />
                  <select
                    className={classes(css.selectDaLinha, vinculado && css.vinculado)}
                    aria-label={t('origens.modal.depositoDaOrigem', { nome: origem.nome })}
                    value={origem.depositoId ?? ''}
                    onChange={(e) => aoTrocarDeposito(e.target.value)}
                  >
                    <option value="">{t('origens.modal.deposito.padrao')}</option>
                    {depositos.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.nome}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>

          <div className={css.acoes}>
            <button
              type="button"
              className={css.renomear}
              title={t('origens.modal.renomear')}
              aria-label={acaoDoItem(t('origens.modal.renomear'), origem.nome)}
              onClick={(e) => {
                e.stopPropagation();
                aoComecarRenomeacao();
              }}
            >
              <Edit3 size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={css.excluir}
              title={t('origens.modal.excluir')}
              aria-label={acaoDoItem(t('origens.modal.excluir'), origem.nome)}
              onClick={(e) => {
                e.stopPropagation();
                aoExcluir();
              }}
            >
              <Trash2 size={15} aria-hidden="true" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
