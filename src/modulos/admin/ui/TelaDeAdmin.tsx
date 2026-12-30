// Painel do Admin da Plataforma (F8-T08, F8-T09, F8-T12; D-59, D-71). Desde a F14-T05 (AF-51), a lista que não pôde ser
// lida mostra o motivo, com "Tentar de novo".
import { Plus, RefreshCw } from 'lucide-react';
import { useCallback, useRef, useState, type FormEvent } from 'react';

import type { EmpresaResumo, EntradaDeNovaEmpresa } from '@modulos/empresa/publico/aplicacao';
import type { ErroDoAppLido } from '@plataforma/aplicacao/registradorDeErros';
import { mensagemDoErro } from '@plataforma/i18n/erros';
import { acaoDoItem, t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import { AvisoDeFalha } from '@plataforma/ui/componentes/AvisoDeFalha';
import { Field } from '@plataforma/ui/componentes/Field';
import { Janela } from '@plataforma/ui/componentes/Janela';
import { Tabs } from '@plataforma/ui/componentes/Tabs';
import { useLeituras } from '@plataforma/ui/dados/useLeituras';

import type { EntradaDePlano, PlanoCadastrado } from '../aplicacao/planos';
import { SITUACOES_VALIDAS, validarMotivoDeAcesso, type SituacaoValida } from '../dominio/acessoPlataforma';
import { useDependenciasDoAdmin } from './dependencias';
import { NovaEmpresaModal } from './NovaEmpresaModal';
import { PlanoFormModal } from './PlanoFormModal';
import css from './TelaDeAdmin.module.css';

interface ListasDoPainel {
  readonly empresas: readonly EmpresaResumo[];
  readonly planos: readonly PlanoCadastrado[];
  readonly erros: readonly ErroDoAppLido[];
}
const SEM_LISTAS: ListasDoPainel = { empresas: [], planos: [], erros: [] };

export function TelaDeAdmin() {
  const { repositorio, navegarParaEmpresa } = useDependenciasDoAdmin();
  const [aba, setAba] = useState<'empresas' | 'planos' | 'erros'>('empresas');
  const [modalEmpresa, setModalEmpresa] = useState(false);
  const [modalPlano, setModalPlano] = useState<{ aberto: boolean; alvo: PlanoCadastrado | null }>({
    aberto: false,
    alvo: null,
  });
  const [modalAcesso, setModalAcesso] = useState<EmpresaResumo | null>(null);
  const [motivoAcesso, setMotivoAcesso] = useState('');
  const campoDoMotivo = useRef<HTMLInputElement>(null);

  const ler = useCallback(async () => {
    const [empresas, planos, erros] = await Promise.all([
      repositorio.listarEmpresas(),
      repositorio.listarPlanos(),
      repositorio.listarErrosApp(50),
    ]);
    return { empresas, planos, erros };
  }, [repositorio]);
  // A lista que não pôde ser lida dá o motivo, com "Tentar de novo" (F14-T05, AF-51).
  const leituras = useLeituras<ListasDoPainel>(ler, SEM_LISTAS);
  const { empresas, planos, erros } = leituras.dados;
  const { recarregar, erro: erroAoCarregar } = leituras;
  const criarEmpresa = async (entrada: EntradaDeNovaEmpresa, plano: PlanoCadastrado) => {
    const r = await repositorio.criadorDeEmpresa.criarEmpresa(entrada, plano.id, plano, plano.versao);
    if (!r.ok) {
      toast.error(mensagemDoErro(r.erro));
      return false;
    }
    toast.success(t('admin.empresa.criada', { nome: entrada.nome }));
    await recarregar();
    return true;
  };

  const salvarPlano = async (entrada: EntradaDePlano) => {
    const r = await repositorio.salvarPlano(entrada);
    if (!r.ok) {
      toast.error(mensagemDoErro(r.erro));
      return false;
    }
    toast.success(t('admin.plano.salvo'));
    await recarregar();
    return true;
  };

  const mudarSituacao = async (empresaId: string, situacao: SituacaoValida) => {
    const r = await repositorio.alterarSituacaoEmpresa(empresaId, situacao);
    if (!r.ok) toast.error(mensagemDoErro(r.erro));
    else {
      toast.success(t('admin.empresa.situacaoSalva'));
      await recarregar();
    }
  };

  const mudarPlano = async (empresaId: string, planoId: string) => {
    const plano = planos.find((p) => p.id === planoId);
    if (!plano) return;
    const r = await repositorio.alterarPlanoEmpresa(empresaId, plano);
    if (!r.ok) toast.error(mensagemDoErro(r.erro));
    else {
      toast.success(t('admin.empresa.planoSalvo'));
      await recarregar();
    }
  };

  const confirmarAcesso = async (e: FormEvent) => {
    e.preventDefault();
    if (!modalAcesso) return;
    const valid = validarMotivoDeAcesso(motivoAcesso);
    if (!valid.ok) {
      toast.error(t('admin.acesso.motivoCurto'));
      return;
    }
    const r = await repositorio.registrarAcessoDaPlataforma(modalAcesso.id, valid.motivo);
    if (!r.ok) {
      toast.error(mensagemDoErro(r.erro));
      return;
    }
    const entradasLojas = Object.entries(modalAcesso.situacaoLojas);
    const lojaAlvo = entradasLojas.find(([, s]) => s === 'ativa')?.[0] ?? entradasLojas[0]?.[0] ?? 'principal';
    const empId = modalAcesso.id;
    setModalAcesso(null);
    setMotivoAcesso('');
    navegarParaEmpresa(empId, lojaAlvo);
  };

  return (
    <div className={css.pagina}>
      <div className={css.topo}>
        <h1 className={css.titulo}>{t('admin.titulo')}</h1>
        <div className={css.acoes}>
          {aba === 'empresas' && (
            <button type="button" onClick={() => setModalEmpresa(true)} className={css.primario}>
              <Plus size={15} />
              <span>{t('admin.novaEmpresa')}</span>
            </button>
          )}
          {aba === 'planos' && (
            <button type="button" onClick={() => setModalPlano({ aberto: true, alvo: null })} className={css.primario}>
              <Plus size={15} />
              <span>{t('admin.novoPlano')}</span>
            </button>
          )}
          {aba === 'erros' && (
            <button type="button" onClick={() => void recarregar()} className={css.secundario}>
              <RefreshCw size={14} />
              <span>{t('admin.erros.atualizar')}</span>
            </button>
          )}
        </div>
      </div>

      {erroAoCarregar !== null && (
        <AvisoDeFalha
          texto={t('admin.erroAoCarregar', { mensagem: erroAoCarregar })}
          aoTentarDeNovo={() => void recarregar()}
        />
      )}

      <Tabs
        rotulo={t('admin.titulo')}
        ativa={aba}
        aoMudar={setAba}
        abas={[
          { id: 'empresas', rotulo: `${t('admin.aba.empresas')} (${empresas.length})` },
          { id: 'planos', rotulo: `${t('admin.aba.planos')} (${planos.length})` },
          { id: 'erros', rotulo: `${t('admin.aba.erros')} (${erros.length})` },
        ]}
      />

      {aba === 'empresas' && (
        <div className={css.lista}>
          {empresas.map((emp) => (
            <div key={emp.id} className={css.cartao}>
              <div className={css.linha}>
                <div>
                  <strong>{emp.nome}</strong> <span className={css.meta}>({emp.id})</span>
                </div>
                <div className={css.acoes}>
                  <select
                    aria-label={`${t('empresa.situacao')} ${emp.nome}`}
                    value={emp.situacao}
                    onChange={(e) => void mudarSituacao(emp.id, e.target.value as SituacaoValida)}
                    className={css.entrada}
                  >
                    {SITUACOES_VALIDAS.map((s) => (
                      <option key={s} value={s}>
                        {t(`empresa.situacao.${s}`)}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label={`${t('empresa.plano')} ${emp.nome}`}
                    value={emp.assinatura.planoId}
                    onChange={(e) => void mudarPlano(emp.id, e.target.value)}
                    className={css.entrada}
                  >
                    {planos.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nome}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setModalAcesso(emp)}
                    aria-label={acaoDoItem(t('admin.acessar'), emp.nome)}
                    className={css.secundario}
                  >
                    {t('admin.acessar')}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {aba === 'planos' && (
        <div className={css.lista}>
          {planos.map((p) => (
            <div key={p.id} className={css.cartao}>
              <div className={css.linha}>
                <div>
                  <strong>{p.nome}</strong>{' '}
                  <span className={css.meta}>
                    ({p.id} · v{p.versao})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setModalPlano({ aberto: true, alvo: p })}
                  aria-label={acaoDoItem(t('equipe.editar'), p.nome)}
                  className={css.secundario}
                >
                  {t('equipe.editar')}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {aba === 'erros' && (
        <div className={css.lista}>
          {erros.length === 0 ? (
            <div className={css.vazio}>{t('admin.erros.vazio')}</div>
          ) : (
            erros.map((er) => (
              <div key={er.id} className={css.cartao}>
                <div className={css.linha}>
                  <strong>{er.mensagem}</strong>
                  <span className={css.meta}>
                    {er.rota} · {er.appVersao} · {er.em?.toLocaleString('pt-BR') ?? ''}
                  </span>
                </div>
                {er.pilha && <pre className={css.pilha}>{er.pilha}</pre>}
              </div>
            ))
          )}
        </div>
      )}

      {modalEmpresa && (
        <NovaEmpresaModal aberto aoFechar={() => setModalEmpresa(false)} planos={planos} aoCriar={criarEmpresa} />
      )}
      {modalPlano.aberto && (
        <PlanoFormModal
          aberto
          aoFechar={() => setModalPlano({ aberto: false, alvo: null })}
          plano={modalPlano.alvo}
          aoSalvar={salvarPlano}
        />
      )}
      {modalAcesso && (
        <Janela
          aoFechar={() => setModalAcesso(null)}
          titulo={t('admin.acesso.titulo')}
          subtitulo={modalAcesso.nome}
          focoInicial={campoDoMotivo}
        >
          <form onSubmit={(e) => void confirmarAcesso(e)} className={css.formulario}>
            <Field rotulo={t('admin.acesso.motivo')} className={css.campo} classeDoRotulo={css.rotulo}>
              {(campo) => (
                <input
                  {...campo}
                  ref={campoDoMotivo}
                  value={motivoAcesso}
                  onChange={(e) => setMotivoAcesso(e.target.value)}
                  required
                  className={css.entrada}
                />
              )}
            </Field>
            <div className={css.acoes}>
              <button type="button" onClick={() => setModalAcesso(null)} className={css.secundario}>
                {t('equipe.cancelar')}
              </button>
              <button type="submit" className={css.primario}>
                {t('admin.acesso.confirmar')}
              </button>
            </div>
          </form>
        </Janela>
      )}
    </div>
  );
}
