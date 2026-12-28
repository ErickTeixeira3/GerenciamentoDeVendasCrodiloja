// O layout da loja (F4-T02.d; antes a 2ª metade de `src/App.jsx`): barra, as seções e os modais globais. As seções vêm
// dos módulos (`modulos.ui.ts`, F4-T08.b): uma seção com `Tela` ou `carregarTela` a monta, e a tela lê a sessão
// sozinha: o PDV pelo `ProvedorDoPdv` e o layout pelo `ProvedorDoLayout` (F5-T03.b2), Vendas pelo
// `ProvedorDoHistorico` (F5-T04.a), Produtos pelos provedores do catálogo e do estoque (F5-T05) e Regras de Preço pelos
// `ProvedoresDePrecos` (F5-T06). As telas antigas saíram na F5-T08.
// A seção e a aba interna vêm da URL (F4-T02.a e T02.c); cada seção monta na 1ª visita e depois só se esconde
// (`<Activity>`, F4-T02.b, M7), sem perder filtros e formulários. Desde a F4-T04, as telas das seções vêm sob demanda
// (`telasDasSecoes.ts`), com o carregamento enquanto chegam.
import { Activity, Suspense, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useStore } from 'zustand';

import { useAlertasDaSessao } from '../alertasDaSessao';
import { useContagensDasColecoes } from '../colecoesDaSessao';
import type { ComposicaoDaSessao, EmpresaELoja } from '../composicao';
import { useConexao } from '../providers/conexao';
import { aplicarAtualizacao, atualizacaoDisponivel, observarAtualizacaoPwa } from '../pwa';
import { caminhoDaSecao, lerRota, SECAO_INICIAL, type Secao } from '../rotas';
import { ErrorBoundary } from '../gates/ErrorBoundary';
import { SECOES_DECLARADAS, SLOTS_DECLARADOS } from '../modulos.ui';
import { BannersDoShell } from './BannersDoShell';
import { Navbar } from './Navbar';
import { ProvedorDoAdmin } from '@modulos/admin/publico/ui';
import type { RepositorioDoAdmin } from '@modulos/admin/publico/aplicacao';
import { ProvedorDoCatalogo } from '@modulos/catalogo/publico/ui';
import { ProvedorDaEmpresa } from '@modulos/empresa/publico/ui';
import { ProvedorDaEquipe } from '@modulos/equipe/publico/ui';
import { ProvedorDoEstoque } from '@modulos/estoque/publico/ui';
import { depositosEmOrdem } from '@modulos/estoque/publico/dominio';
import { origensEmOrdem } from '@modulos/origens/publico/dominio';
import { OrigensModal } from '@modulos/origens/publico/ui';
import { ProvedorDoHistorico, ProvedorDoPdv, restaurarRascunhoNoCarrinho } from '@modulos/vendas/publico/ui';
import type { ContaLogada } from '@plataforma/aplicacao/autenticacao';
import type { RegistradorDeErros } from '@plataforma/aplicacao/registradorDeErros';
import { t } from '@plataforma/i18n/t';
import { ConfirmDialog } from '@plataforma/ui/componentes/ConfirmDialog';
import { podeNaSessao } from '@plataforma/ui/sessao/store';
import { useValores } from '@plataforma/ui/dados/useValores';
import { useCelularDeitado } from '@plataforma/ui/hooks/useMediaQuery';
import type { LayoutDoApp } from '@plataforma/ui/layout/layout';
import type { AbasDaSecao } from '@plataforma/ui/layout/abas';
import { ProvedorDasAbas } from '@plataforma/ui/layout/ProvedorDasAbas';
import { ProvedorDoLayout } from '@plataforma/ui/layout/ProvedorDoLayout';
import { ProvedorDeSlots } from '@plataforma/ui/layout/Slots';

import {
  dependenciasDePdvDaSessao,
  dependenciasDoHistoricoDaSessao,
  reconciliarPendentesDaSessao,
} from './dependenciasDeVendas';
import { dependenciasDePrecos } from './dependenciasDePrecos';
import { podeVerAba, podeVerSecao } from './permissoesDeTela';
import { ProvedoresDePrecos } from './ProvedoresDePrecos';
import { abasDaSecao, precarregarTelas, telaDoModulo } from './telasDasSecoes';
import { useDependenciasDeProdutos } from './dependenciasDeProdutos';
import { TelaDeCarregamento } from './TelaDeCarregamento';
import css from './AppShell.module.css';

// Antes da sessão abrir, as listas vazias do cabeçalho (F9-T06: só o topo usa os itens aqui; o resto lê contagem).
const SEM_ORIGENS_E_DEPOSITOS = Object.freeze({ origens: [], depositos: [] });
const SEM_SELECOES = Object.freeze({ origemAtual: '', depositoSelecionado: '' });

interface Props {
  readonly sessao: ComposicaoDaSessao;
  readonly onde: EmpresaELoja;
  readonly user: ContaLogada;
  readonly admin?: RepositorioDoAdmin;
  readonly errosApp?: RegistradorDeErros;
}

export function AppShell({ sessao, onde, user, admin, errosApp }: Props) {
  const rota = lerRota(useLocation().pathname);
  const navegar = useNavigate();
  const secaoAtual: Secao = rota.tipo === 'loja' && rota.secao ? rota.secao : SECAO_INICIAL;
  const [visitadas, setVisitadas] = useState<readonly Secao[]>(() => [secaoAtual]);
  if (!visitadas.includes(secaoAtual)) setVisitadas([...visitadas, secaoAtual]);
  const modo = (secao: Secao) => (secao === secaoAtual ? 'visible' : 'hidden');
  // A última aba interna de cada seção, para voltar a ela ao trocar de seção (F4-T02.c).
  const [subs, setSubs] = useState<Partial<Record<Secao, string>>>({});
  const subDaUrl = rota.tipo === 'loja' ? rota.sub : null;
  if (subDaUrl && subs[secaoAtual] !== subDaUrl) setSubs({ ...subs, [secaoAtual]: subDaUrl });

  // Dados do cabeçalho e contagens das abas sem assinar arrays inteiros das demais coleções (F9-T06). As origens e os
  // depósitos são as entidades (F13-T04, F13-T03): o topo e o modal recebem só os ativos, em ordem.
  const storesTopo = useMemo(
    () => ({ origens: sessao.colecoes.origens, depositos: sessao.colecoes.depositos }),
    [sessao],
  );
  const { origens, depositos: deposits } = useValores(storesTopo, SEM_ORIGENS_E_DEPOSITOS);
  const events = useMemo(() => origensEmOrdem(origens), [origens]);
  const contagens = useContagensDasColecoes(sessao.colecoes);
  const alertas = useAlertasDaSessao(sessao);
  const { online, relogioDesajustado } = useConexao();
  const temAtualizacao = useSyncExternalStore(observarAtualizacaoPwa, atualizacaoDisponivel);
  const pendentesCount = useStore(sessao.vendasPendentes, (s) => s.pendentes.length);
  const rejeitadas = useStore(sessao.vendasPendentes, (s) => s.rejeitadas);

  // Origem e depósito selecionados: guardados por conta, empresa e loja e validados contra as listas (F4-T01.b, M15)
  const { origemAtual: currentEventId } = useValores(sessao.selecoes, SEM_SELECOES);
  const setCurrentEventId = (id: string) => sessao.selecoes.origemAtual.escolher(id);

  // Depois do login, as telas das seções são baixadas antes de abertas, para abrirem sem rede (F4-T04).
  useEffect(() => precarregarTelas(), []);
  useEffect(
    () => reconciliarPendentesDaSessao(sessao, onde.empresaId, onde.lojaId, errosApp),
    [sessao, onde.empresaId, onde.lojaId, errosApp],
  );

  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [isHeaderHidden, setIsHeaderHidden] = useState(false);

  // O cabeçalho só fica oculto em celular deitado: fora dele, volta a aparecer (F5-T02.d: pela consulta de mídia, no
  // lugar dos ouvintes de `resize` e `orientationchange`).
  const celularDeitado = useCelularDeitado();
  if (isHeaderHidden && !celularDeitado) setIsHeaderHidden(false);

  const irParaSecao = (secao: Secao) => {
    if (secao !== secaoAtual) navegar(caminhoDaSecao(onde, secao, subs[secao]));
    setIsHeaderHidden(false);
  };

  // O layout e as dependências que as telas dos módulos leem sozinhas (F5-T03.b2).
  const layout: LayoutDoApp = {
    cabecalhoOculto: isHeaderHidden,
    definirCabecalhoOculto: setIsHeaderHidden,
    irParaSecao,
  };
  const estadoSessao = useStore(sessao.sessao, (s) => s);
  const avisosDaSituacao = estadoSessao.avisos;
  const veCusto = podeNaSessao('custo.ver')(estadoSessao);
  const secoesPermitidas = useMemo(
    () => SECOES_DECLARADAS.filter((s) => podeVerSecao(s, estadoSessao)),
    [estadoSessao],
  );
  const secoesVisiveisIds = useMemo(() => secoesPermitidas.map((s) => s.id), [secoesPermitidas]);
  const dependenciasDaEquipe = useMemo(() => ({ repositorio: sessao.repositorios.equipe }), [sessao]);
  const dependenciasDaEmpresa = useMemo(() => ({ repositorio: sessao.repositorios.empresa }), [sessao]);
  const dependenciasDoAdmin = useMemo(
    () =>
      admin
        ? {
            repositorio: admin,
            navegarParaEmpresa: (empresaId: string, lojaId: string) =>
              void navegar(caminhoDaSecao({ empresaId, lojaId }, SECAO_INICIAL)),
          }
        : null,
    [admin, navegar],
  );
  const dependenciasDoPdv = useMemo(
    () => dependenciasDePdvDaSessao(sessao, onde, online, errosApp),
    [sessao, onde, online, errosApp],
  );
  const dependenciasDoHistorico = useMemo(() => dependenciasDoHistoricoDaSessao(sessao, veCusto), [sessao, veCusto]);
  const dependenciasDosPrecos = useMemo(() => dependenciasDePrecos(sessao, () => setIsEventModalOpen(true)), [sessao]);

  const dependenciasDeProdutos = useDependenciasDeProdutos(sessao);

  // As abas de uma seção (F5-T05.a): as declaradas pelos módulos, a ativa pela URL (ou a última, ou a 1ª).
  const tamanhoDaColecao = (colecao: string) => contagens[colecao];
  const abasDe = (secao: Secao): AbasDaSecao | null => {
    const abas = abasDaSecao(secao, tamanhoDaColecao, (a) => podeVerAba(a, estadoSessao));
    const primeira = abas[0];
    if (!primeira) return null;
    const pedida = subs[secao];
    return {
      abas,
      ativa: pedida && abas.some((a) => a.sub === pedida) ? pedida : primeira.sub,
      irPara: (sub) => navegar(caminhoDaSecao(onde, secao, sub)),
    };
  };

  const registrarErroDeSecao = (secao: string) => (erro: Error) => {
    void errosApp?.registrar(erro, { empresaId: onde.empresaId, lojaId: onde.lojaId, contexto: { secao } });
  };

  const depositosDoModal = useMemo(() => depositosEmOrdem(deposits), [deposits]);
  const primeiraRejeitada = rejeitadas[0];
  const restaurarPrimeiraRejeitada = () => {
    if (!primeiraRejeitada) return;
    restaurarRascunhoNoCarrinho(sessao.carrinho, primeiraRejeitada.rascunho);
    sessao.vendasPendentes.removerRejeitada(primeiraRejeitada.id);
    irParaSecao('pdv');
  };
  const dispensarPrimeiraRejeitada = () => {
    if (primeiraRejeitada) sessao.vendasPendentes.removerRejeitada(primeiraRejeitada.id);
  };

  return (
    <div className={css.shell}>
      <a href="#conteudo-principal" className="pular-para-conteudo">
        {t('shell.pularParaConteudo')}
      </a>
      {/* Topo / Navbar */}
      <Navbar
        secaoAtual={secaoAtual}
        irParaSecao={irParaSecao}
        secoesVisiveis={secoesVisiveisIds}
        events={events}
        currentEventId={currentEventId}
        setCurrentEventId={setCurrentEventId}
        onOpenNewEventModal={() => setIsEventModalOpen(true)}
        user={user}
        isHeaderHidden={isHeaderHidden}
        pendentesCount={pendentesCount}
      />

      {/* Conteúdo Principal de acordo com a Aba */}
      <main id="conteudo-principal" tabIndex={-1} className={css.conteudo}>
        <BannersDoShell
          avisosDaSituacao={avisosDaSituacao}
          alertas={alertas}
          atualizacaoDisponivel={temAtualizacao}
          aoAtualizarPwa={() => void aplicarAtualizacao()}
          relogioDesajustado={relogioDesajustado}
          rejeitadasCount={rejeitadas.length}
          aoRestaurarRejeitada={restaurarPrimeiraRejeitada}
          aoDispensarRejeitada={dispensarPrimeiraRejeitada}
        />
        <ProvedorDoLayout valor={layout}>
          <ProvedorDoPdv valor={dependenciasDoPdv}>
            <ProvedorDoHistorico valor={dependenciasDoHistorico}>
              <ProvedoresDePrecos valor={dependenciasDosPrecos}>
                <ProvedorDoCatalogo valor={dependenciasDeProdutos.catalogo}>
                  <ProvedorDoEstoque valor={dependenciasDeProdutos.estoque}>
                    <ProvedorDaEquipe valor={dependenciasDaEquipe}>
                      <ProvedorDaEmpresa valor={dependenciasDaEmpresa}>
                        <ProvedorDeSlots valor={SLOTS_DECLARADOS}>
                          {secoesPermitidas.map((s) => {
                            const Tela = s.Tela ?? telaDoModulo(s.id);
                            const abas = abasDe(s.id);
                            const telaBase = Tela ? <Tela /> : null;
                            const tela =
                              s.id === 'admin' && dependenciasDoAdmin ? (
                                <ProvedorDoAdmin valor={dependenciasDoAdmin}>{telaBase}</ProvedorDoAdmin>
                              ) : (
                                telaBase
                              );
                            return (
                              visitadas.includes(s.id) && (
                                <Activity key={s.id} mode={modo(s.id)}>
                                  <ErrorBoundary secao={t(s.rotulo)} aoCapturar={registrarErroDeSecao(s.id)}>
                                    <Suspense fallback={<TelaDeCarregamento />}>
                                      {abas ? <ProvedorDasAbas valor={abas}>{tela}</ProvedorDasAbas> : tela}
                                    </Suspense>
                                  </ErrorBoundary>
                                </Activity>
                              )
                            );
                          })}
                          {!secoesVisiveisIds.includes(secaoAtual) && (
                            <div role="alert" className={css.avisoSituacao}>
                              {t('shell.semPermissao')}
                            </div>
                          )}
                        </ProvedorDeSlots>
                      </ProvedorDaEmpresa>
                    </ProvedorDaEquipe>
                  </ProvedorDoEstoque>
                </ProvedorDoCatalogo>
              </ProvedoresDePrecos>
            </ProvedorDoHistorico>
          </ProvedorDoPdv>
        </ProvedorDoLayout>
      </main>

      {/* Gestão das origens (F5-T07): o rascunho fica na sessão, então o modal só monta aberto. */}
      <OrigensModal
        aberto={isEventModalOpen}
        aoFechar={() => setIsEventModalOpen(false)}
        origens={events}
        depositos={depositosDoModal}
        origemAtual={currentEventId}
        escolherOrigem={setCurrentEventId}
        acoes={sessao.repositorios.origens}
        rascunho={sessao.rascunhos.origens}
      />

      {/* Modais de Confirmação na Tela */}
      <ConfirmDialog />
    </div>
  );
}
