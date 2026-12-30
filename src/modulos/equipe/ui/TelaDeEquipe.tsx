// Tela de gestão da equipe e convites (F8-T01, F8-T11; D-57, D-48). Desde a F14-T05 (AF-51), a lista que não pôde ser
// lida mostra o motivo, com "Tentar de novo", e o link que não pôde ser copiado aparece para copiar à mão.
import { Copy, MailPlus, UserPlus } from 'lucide-react';
import { useCallback, useState } from 'react';

import { mensagemDoErro } from '@plataforma/i18n/erros';
import { acaoDoItem, t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import { AvisoDeFalha } from '@plataforma/ui/componentes/AvisoDeFalha';
import { Tabs } from '@plataforma/ui/componentes/Tabs';
import { useLeituras } from '@plataforma/ui/dados/useLeituras';
import { useSessao } from '@plataforma/ui/sessao/useSessao';

import {
  caminhoDoConvite,
  conviteEstaPendente,
  podeGerirConvite,
  situacaoEfetivaDoConvite,
  type ConviteDaEquipe,
  type EntradaDeConvite,
} from '../aplicacao/convites';
import type { LojaDaEquipe } from '../aplicacao/equipe';
import {
  escopoDeGestaoDaEquipe,
  lojaDaEquipeVista,
  podeGerirMembro,
  type EntradaDeMembro,
  type MembroDaEquipe,
} from '../aplicacao/membros';
import { salvarMembroDaEquipe } from '../aplicacao/salvarMembro';
import { ConviteFormModal } from './ConviteFormModal';
import { useDependenciasDaEquipe } from './dependencias';
import { MembroFormModal } from './MembroFormModal';
import css from './TelaDeEquipe.module.css';

interface ListasDaEquipe {
  readonly membros: readonly MembroDaEquipe[];
  readonly lojas: readonly LojaDaEquipe[];
  readonly convites: readonly ConviteDaEquipe[];
}
const SEM_LISTAS: ListasDaEquipe = { membros: [], lojas: [], convites: [] };

export function TelaDeEquipe() {
  const { repositorio } = useDependenciasDaEquipe();
  const sessao = useSessao((s) => s);
  const escopo = escopoDeGestaoDaEquipe(sessao.ator, sessao.contexto.lojaId, sessao.acoes);

  const [aba, setAba] = useState<'membros' | 'convites'>('membros');
  const [modalMembro, setModalMembro] = useState<{ aberto: boolean; alvo: MembroDaEquipe | null }>({
    aberto: false,
    alvo: null,
  });
  const [modalConvite, setModalConvite] = useState(false);

  // O gerente de uma loja vê só a equipe da loja aberta (D-94, F12-T07); quem administra a empresa vê todos.
  const soDaLoja = lojaDaEquipeVista(escopo, sessao.contexto.lojaId);
  const ler = useCallback(async () => {
    const [membros, lojas, convites] = await Promise.all([
      repositorio.listarMembros(soDaLoja),
      repositorio.listarLojas(),
      repositorio.listarConvites(soDaLoja),
    ]);
    return { membros, lojas, convites };
  }, [repositorio, soDaLoja]);
  // A lista que não pôde ser lida dá o motivo, com "Tentar de novo" (F14-T05, AF-51).
  const leituras = useLeituras<ListasDaEquipe>(ler, SEM_LISTAS);
  const { membros, lojas, convites } = leituras.dados;
  const { carregando, recarregar, erro: erroAoCarregar, lidasEm: agora } = leituras;

  const lojasAtivas = lojas.filter((l) => l.situacao === 'ativa').map((l) => l.id);

  // As regras da equipe valem no caso de uso (F12-T03, AF-16): a tela só mostra o motivo da recusa.
  const salvarMembro = async (entrada: EntradaDeMembro, anterior: MembroDaEquipe | null): Promise<boolean> => {
    const r = await salvarMembroDaEquipe(
      repositorio,
      { ator: sessao.ator, uid: sessao.conta.uid, lojaId: sessao.contexto.lojaId, acoes: sessao.acoes },
      { entrada, anterior, lojasAtivas },
    );
    if (!r.ok) {
      toast.error(mensagemDoErro(r.erro));
      return false;
    }
    toast.success(t('equipe.salvo'));
    await recarregar();
    return true;
  };

  const criarConvite = async (entrada: EntradaDeConvite): Promise<boolean> => {
    const r = await repositorio.criarConvite(entrada);
    if (!r.ok) {
      toast.error(mensagemDoErro(r.erro));
      return false;
    }
    toast.success(t('equipe.conviteCriado'));
    await recarregar();
    return true;
  };

  const copiarLink = async (convite: ConviteDaEquipe) => {
    const origem = typeof window !== 'undefined' && window.location ? window.location.origin : '';
    const url = `${origem}${caminhoDoConvite(convite.empresaId, convite.id)}`;
    // Sem a área de transferência (ou com a cópia recusada), o link aparece para copiar à mão (F14-T05, AF-51).
    try {
      if (!navigator.clipboard) throw new Error('sem área de transferência');
      await navigator.clipboard.writeText(url);
      toast.success(t('equipe.linkCopiado'));
    } catch (erro) {
      console.warn('Não foi possível copiar o link do convite:', erro);
      toast.error(t('equipe.linkNaoCopiado', { url }));
    }
  };

  const cancelarConvite = async (convite: ConviteDaEquipe) => {
    const r = await repositorio.cancelarConvite(convite);
    if (!r.ok) {
      toast.error(mensagemDoErro(r.erro));
      return;
    }
    toast.success(t('equipe.conviteCancelado'));
    await recarregar();
  };

  const podeEditarAlgo = escopo !== 'nenhum' && !sessao.soLeitura;

  return (
    <div className={css.pagina}>
      <div className={css.topo}>
        <h1 className={css.titulo}>{t('equipe.titulo')}</h1>
        {podeEditarAlgo && (
          <div className={css.acoes}>
            <button type="button" onClick={() => setModalConvite(true)} className={css.secundario}>
              <MailPlus size={15} />
              <span>{t('equipe.novoConvite')}</span>
            </button>
            <button type="button" onClick={() => setModalMembro({ aberto: true, alvo: null })} className={css.primario}>
              <UserPlus size={15} />
              <span>{t('equipe.novoMembro')}</span>
            </button>
          </div>
        )}
      </div>

      {erroAoCarregar !== null && (
        <AvisoDeFalha
          texto={t('equipe.erroAoCarregar', { mensagem: erroAoCarregar })}
          aoTentarDeNovo={() => void recarregar()}
        />
      )}

      <Tabs
        rotulo={t('equipe.titulo')}
        ativa={aba}
        aoMudar={setAba}
        abas={[
          { id: 'membros', rotulo: `${t('equipe.aba.membros')} (${membros.length})` },
          { id: 'convites', rotulo: `${t('equipe.aba.convites')} (${convites.length})` },
        ]}
      />

      {!carregando && aba === 'membros' && (
        <div className={css.lista}>
          {membros.length === 0 ? (
            <div className={css.vazio}>{t('equipe.vazia')}</div>
          ) : (
            membros.map((m) => {
              const gerenciavel =
                podeEditarAlgo &&
                podeGerirMembro(sessao.ator, sessao.conta.uid, m, sessao.contexto.lojaId, sessao.acoes);
              return (
                <div key={m.uid} className={css.cartao}>
                  <div className={css.info}>
                    <span className={css.nome}>{m.nome || m.uid}</span>
                    <div className={css.meta}>
                      <span className={`${css.badge} ${m.ativo ? '' : css.badgeInativo}`}>
                        {m.ativo ? t('equipe.status.ativo') : t('equipe.status.inativo')}
                      </span>
                      {m.papelEmpresa && (
                        <span className={css.badge}>
                          {m.papelEmpresa === 'titular' ? t('equipe.papel.titular') : t('equipe.papel.gerenteEmpresa')}
                        </span>
                      )}
                      {Object.entries(m.lojas).map(([lid, papel]) => (
                        <span key={lid} className={css.badge}>
                          {lojas.find((l) => l.id === lid)?.nome ?? lid}:{' '}
                          {papel === 'gerente' ? t('equipe.papel.gerenteLoja') : t('equipe.papel.vendedor')}
                        </span>
                      ))}
                    </div>
                  </div>
                  {gerenciavel && (
                    <div className={css.acoes}>
                      <button
                        type="button"
                        onClick={() => setModalMembro({ aberto: true, alvo: m })}
                        aria-label={acaoDoItem(t('equipe.editar'), m.nome || m.uid)}
                        className={css.secundario}
                      >
                        {t('equipe.editar')}
                      </button>
                      <button
                        type="button"
                        onClick={() => void salvarMembro({ ...m, ativo: !m.ativo }, m)}
                        aria-label={acaoDoItem(t(m.ativo ? 'equipe.desativar' : 'equipe.reativar'), m.nome || m.uid)}
                        className={m.ativo ? css.perigo : css.secundario}
                      >
                        {m.ativo ? t('equipe.desativar') : t('equipe.reativar')}
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {!carregando && aba === 'convites' && (
        <div className={css.lista}>
          {convites.length === 0 ? (
            <div className={css.vazio}>{t('equipe.convitesVazios')}</div>
          ) : (
            convites.map((c) => {
              const pendente = conviteEstaPendente(c, agora);
              const podeCancelar =
                podeEditarAlgo && podeGerirConvite(sessao.ator, sessao.contexto.lojaId, c, sessao.acoes);
              return (
                <div key={c.id} className={css.cartao}>
                  <div className={css.info}>
                    <span className={css.nome}>{c.email}</span>
                    <div className={css.meta}>
                      <span className={css.badge}>
                        {t(`equipe.convite.situacao.${situacaoEfetivaDoConvite(c, agora)}`)}
                      </span>
                      <span>{c.expiraEm.toLocaleDateString('pt-BR')}</span>
                    </div>
                  </div>
                  {pendente && (
                    <div className={css.acoes}>
                      <button
                        type="button"
                        onClick={() => void copiarLink(c)}
                        aria-label={acaoDoItem(t('equipe.copiarLink'), c.email)}
                        className={css.secundario}
                      >
                        <Copy size={14} />
                        <span>{t('equipe.copiarLink')}</span>
                      </button>
                      {podeCancelar && (
                        <button
                          type="button"
                          onClick={() => void cancelarConvite(c)}
                          aria-label={acaoDoItem(t('equipe.cancelarConvite'), c.email)}
                          className={css.perigo}
                        >
                          {t('equipe.cancelarConvite')}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {modalMembro.aberto && (
        <MembroFormModal
          aberto
          aoFechar={() => setModalMembro({ aberto: false, alvo: null })}
          membro={modalMembro.alvo}
          lojas={lojas}
          lojaAtualId={sessao.contexto.lojaId}
          escopo={escopo}
          aoSalvar={(entrada) => salvarMembro(entrada, modalMembro.alvo)}
        />
      )}

      {modalConvite && (
        <ConviteFormModal
          aberto
          aoFechar={() => setModalConvite(false)}
          lojas={lojas}
          lojaAtualId={sessao.contexto.lojaId}
          escopo={escopo}
          aoCriar={criarConvite}
        />
      )}
    </div>
  );
}
