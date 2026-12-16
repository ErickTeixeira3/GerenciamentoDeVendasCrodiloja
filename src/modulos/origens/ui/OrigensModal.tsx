// Gestão das origens (F5-T07; antes `components/Eventos/EventosModal.jsx`; ORIG-01 a ORIG-06): criar com o depósito,
// escolher, trocar o depósito de cada uma, renomear e excluir. O visual e os textos são os de hoje (D-66).
// - Monta só aberto, sobre o `Modal` (foco preso e devolvido; ESC fecha, o que antes não havia). O clique no fundo
//   continua sem fechar, como hoje.
// - O que foi digitado fica no rascunho da sessão (`rascunho.ts`), e não se perde ao fechar e abrir (ORIG-06).
// - As gravações passam pela porta `AcoesDasOrigens`; o erro vem no `Result` e vira o aviso de hoje.
import { Calendar, Plus, Warehouse, X } from 'lucide-react';
import { useId, useMemo } from 'react';
import { useStore } from 'zustand';

import { existeNomeDuplicado } from '@plataforma/dominio/texto';
import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import { Modal } from '@plataforma/ui/componentes/Modal';
import { confirmDialog } from '@plataforma/ui/confirmacao/confirmar';
import { useAsyncAction } from '@plataforma/ui/hooks/useAsyncAction';
import type { AcoesDasOrigens } from '../aplicacao/acoes';
import { emOrdemDeNome, type DepositoDaLista, type OrigemDaLista } from './listas';
import { OrigemLinha } from './OrigemLinha';
import type { StoreDoRascunhoDasOrigens } from './rascunho';
import css from './OrigensModal.module.css';

export interface PropsDoOrigensModal {
  readonly aberto: boolean;
  readonly aoFechar: () => void;
  readonly origens: readonly OrigemDaLista[];
  readonly depositos: readonly DepositoDaLista[];
  /** O id da origem atual (vazio: nenhuma). */
  readonly origemAtual: string;
  readonly escolherOrigem: (id: string) => void;
  readonly acoes: AcoesDasOrigens;
  readonly rascunho: StoreDoRascunhoDasOrigens;
}

export function OrigensModal(props: PropsDoOrigensModal) {
  const idDoTitulo = useId();
  return (
    <Modal
      aberto={props.aberto}
      aoFechar={props.aoFechar}
      rotuloPor={idDoTitulo}
      fecharNoFundo={false}
      classeDoFundo={css.fundo}
      classeDoPainel={css.painel}
    >
      <ConteudoDasOrigens {...props} idDoTitulo={idDoTitulo} />
    </Modal>
  );
}

function ConteudoDasOrigens({
  aoFechar,
  origens,
  depositos,
  origemAtual,
  escolherOrigem,
  acoes,
  rascunho,
  idDoTitulo,
}: PropsDoOrigensModal & { readonly idDoTitulo: string }) {
  const idDoNome = useId();
  const { nome, depositoId, renomeacao } = useStore(rascunho);
  const emOrdem = useMemo(() => emOrdemDeNome(origens), [origens]);

  const criar = useAsyncAction(async () => {
    const nomeLimpo = rascunho.getState().nome.trim();
    if (!nomeLimpo) return;
    if (existeNomeDuplicado(origens, nomeLimpo)) toast.warning(t('origens.aviso.nomeDuplicado', { nome: nomeLimpo }));
    const r = await acoes.criar(nomeLimpo, rascunho.getState().depositoId || null);
    if (!r.ok) {
      toast.error(t('origens.erro.criar', { mensagem: mensagemDoErro(r.erro) }));
      return;
    }
    escolherOrigem(r.valor.id);
    toast.success(t('origens.aviso.criada', { nome: nomeLimpo }));
    rascunho.setState({ nome: '', depositoId: '' });
  });

  const salvarNome = async (id: string) => {
    const novo = rascunho.getState().renomeacao?.nome.trim();
    if (!novo) return;
    if (existeNomeDuplicado(origens, novo, id)) toast.warning(t('origens.aviso.nomeDuplicado', { nome: novo }));
    const r = await acoes.atualizar(id, novo);
    if (!r.ok) {
      toast.error(t('origens.erro.renomear', { mensagem: mensagemDoErro(r.erro) }));
      return;
    }
    toast.success(t('origens.aviso.atualizada'));
    rascunho.setState({ renomeacao: null });
  };

  const trocarDeposito = async (origem: OrigemDaLista, novo: string) => {
    const r = await acoes.definirDeposito(origem.id, novo || null);
    if (r.ok) toast.success(t('origens.aviso.depositoAtualizado', { nome: origem.nome }));
    else toast.error(t('origens.erro.deposito', { mensagem: mensagemDoErro(r.erro) }));
  };

  const excluir = async (origem: OrigemDaLista) => {
    const confirmada = await confirmDialog({
      title: t('origens.excluir.titulo'),
      message: t('origens.excluir.mensagem', { nome: origem.nome }),
      confirmText: t('origens.excluir.confirmar'),
      cancelText: t('origens.excluir.cancelar'),
      danger: true,
    });
    if (!confirmada) return;
    const r = await acoes.excluir(origem.id);
    if (!r.ok) {
      toast.error(t('origens.erro.excluir', { mensagem: mensagemDoErro(r.erro) }));
      return;
    }
    // A atual excluída: a 1ª que sobra, como hoje (ORIG-05).
    if (origemAtual === origem.id) escolherOrigem(origens.find((o) => o.id !== origem.id)?.id ?? '');
    toast.success(t('origens.aviso.excluida', { nome: origem.nome }));
  };

  return (
    <>
      <div className={css.cabecalho}>
        <div className={css.titulo}>
          <Calendar size={20} color="var(--primary)" aria-hidden="true" />
          <h2 id={idDoTitulo}>{t('origens.modal.titulo')}</h2>
        </div>
        <button type="button" className={css.fechar} aria-label={t('comum.fechar')} onClick={aoFechar}>
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <form
        className={css.formulario}
        onSubmit={(e) => {
          e.preventDefault();
          void criar.executar();
        }}
      >
        <label htmlFor={idDoNome} className={css.rotulo}>
          {t('origens.modal.criar.rotulo')}
        </label>
        <div className={css.linhaDoNome}>
          <input
            id={idDoNome}
            type="text"
            required
            className={css.campoNovo}
            placeholder={t('origens.modal.criar.exemplo')}
            value={nome}
            onChange={(e) => rascunho.setState({ nome: e.target.value })}
          />
          <button type="submit" className={css.criar} disabled={criar.executando}>
            <Plus size={16} aria-hidden="true" /> {t('origens.modal.criar.botao')}
          </button>
        </div>

        {depositos.length > 0 && (
          <div className={css.depositoNovo}>
            <Warehouse size={13} color="var(--text-muted)" aria-hidden="true" />
            <label htmlFor={`${idDoNome}-deposito`} className={css.rotuloDoDeposito}>
              {t('origens.modal.deposito.rotulo')}
            </label>
            <select
              id={`${idDoNome}-deposito`}
              className={css.selectNovo}
              value={depositoId}
              onChange={(e) => rascunho.setState({ depositoId: e.target.value })}
            >
              <option value="">{t('origens.modal.deposito.padrao')}</option>
              {depositos.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.padrao ? `${d.nome} ${t('origens.modal.deposito.marcaPadrao')}` : d.nome}
                </option>
              ))}
            </select>
          </div>
        )}
      </form>

      <div>
        <div className={css.tituloDaLista}>{t('origens.modal.lista.titulo')}</div>
        <div className={css.lista}>
          {emOrdem.length === 0 ? (
            <div className={css.vazia}>{t('origens.modal.lista.vazia')}</div>
          ) : (
            emOrdem.map((origem) => (
              <OrigemLinha
                key={origem.id}
                origem={origem}
                depositos={depositos}
                selecionada={origem.id === origemAtual}
                nomeEmEdicao={renomeacao?.id === origem.id ? renomeacao.nome : null}
                aoEscolher={() => {
                  escolherOrigem(origem.id);
                  aoFechar();
                }}
                aoComecarRenomeacao={() => rascunho.setState({ renomeacao: { id: origem.id, nome: origem.nome } })}
                aoDigitarNome={(novo) => rascunho.setState({ renomeacao: { id: origem.id, nome: novo } })}
                aoSalvarNome={() => void salvarNome(origem.id)}
                aoCancelarRenomeacao={() => rascunho.setState({ renomeacao: null })}
                aoTrocarDeposito={(novo) => void trocarDeposito(origem, novo)}
                aoExcluir={() => void excluir(origem)}
              />
            ))
          )}
        </div>
      </div>
    </>
  );
}
