// O layout da loja (F4-T02.d; antes a 2ª metade de `src/App.jsx`): barra, as seções e os modais globais. As seções vêm
// dos módulos (`modulos.ui.ts`, F4-T08.b): uma seção com `Tela` ou `carregarTela` a monta, e a tela lê a sessão
// sozinha: o PDV pelo `ProvedorDoPdv` e o layout pelo `ProvedorDoLayout` (F5-T03.b2), Vendas pelo
// `ProvedorDoHistorico` (F5-T04.a), Produtos pelos provedores do catálogo e do estoque (F5-T05) e Regras de Preço pelos
// `ProvedoresDePrecos` (F5-T06). As telas antigas saíram na F5-T08.
// A seção e a aba interna vêm da URL (F4-T02.a e T02.c); cada seção monta na 1ª visita e depois só se esconde
// (`<Activity>`, F4-T02.b, M7), sem perder filtros e formulários. Desde a F4-T04, as telas das seções vêm sob demanda
// (`telasDasSecoes.ts`), com o carregamento enquanto chegam.
import { Activity, Suspense, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useStore } from 'zustand';

import type { ComposicaoDaSessao, EmpresaELoja } from '../composicao';
import { caminhoDaSecao, lerRota, SECAO_INICIAL, type Secao } from '../rotas';
import { ErrorBoundary } from '../gates/ErrorBoundary';
import { SECOES_DECLARADAS, SLOTS_DECLARADOS } from '../modulos.ui';
import { Navbar } from './Navbar';
import { ProvedorDoCatalogo } from '@modulos/catalogo/publico/ui';
import { ProvedorDoEstoque } from '@modulos/estoque/publico/ui';
import { depositosDaTelaV1, OrigensModal, origensDaTelaV1 } from '@modulos/origens/publico/ui';
import {
  ProvedorDoHistorico,
  ProvedorDoPdv,
  type DependenciasDoHistorico,
  type DependenciasDoPdv,
} from '@modulos/vendas/publico/ui';
import type { ContaLogada } from '@plataforma/aplicacao/autenticacao';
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

import { dependenciasDePrecos } from './dependenciasDePrecos';
import { ProvedoresDePrecos } from './ProvedoresDePrecos';
import { abasDaSecao, precarregarTelas, telaDoModulo } from './telasDasSecoes';
import { useDependenciasDeProdutos } from './dependenciasDeProdutos';
import { fonteDaEdicaoV2 } from './edicaoDeVenda';
import { TelaDeCarregamento } from './TelaDeCarregamento';
import css from './AppShell.module.css';

// Antes da sessão abrir, as listas vazias de antes (F4-T01.c).
const SEM_DADOS = Object.freeze({
  categorias: [],
  colecoes: [],
  origens: [],
  depositos: [],
  produtos: [],
  vendas: [],
  regras: [],
  promocoes: [],
  formas: {},
});
const SEM_SELECOES = Object.freeze({ origemAtual: '', depositoSelecionado: 'all' });

interface Props {
  readonly sessao: ComposicaoDaSessao;
  readonly onde: EmpresaELoja;
  readonly user: ContaLogada;
}

export function AppShell({ sessao, onde, user }: Props) {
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

  // Dados do Firestore: as stores da sessão, um listener por coleção (F4-T01.c)
  const dados = useValores(sessao.colecoes, SEM_DADOS);
  const { origens: events, depositos: deposits } = dados;

  // Origem e depósito selecionados: guardados por conta, empresa e loja e validados contra as listas (F4-T01.b, M15)
  const { origemAtual: currentEventId } = useValores(sessao.selecoes, SEM_SELECOES);
  const setCurrentEventId = (id: string) => sessao.selecoes.origemAtual.escolher(id);

  // Depois do login, as telas das seções são baixadas antes de abertas, para abrirem sem rede (F4-T04).
  useEffect(() => precarregarTelas(), []);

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
  const avisosDaSituacao = useStore(sessao.sessao, (s) => s.avisos);
  const veCusto = useStore(sessao.sessao, podeNaSessao('custo.ver'));
  const dependenciasDoPdv = useMemo<DependenciasDoPdv>(
    () => ({
      listas: sessao.colecoes,
      origemAtual: sessao.selecoes.origemAtual,
      carrinho: sessao.carrinho,
      registrar: sessao.casosDeUso.vendas.registrar,
      lerFoto: (id) => sessao.repositorios.produtos.lerFoto(id),
    }),
    [sessao],
  );
  const dependenciasDoHistorico = useMemo<DependenciasDoHistorico>(() => {
    const { vendas, origens, produtos, categorias, colecoes, regras } = sessao.colecoes;
    return {
      listas: { vendas, origens, produtos, categorias, colecoes, regras },
      origemAtual: sessao.selecoes.origemAtual,
      editar: sessao.casosDeUso.vendas.editar,
      cancelar: sessao.casosDeUso.vendas.cancelar,
      veCusto,
      edicaoV2: fonteDaEdicaoV2(sessao),
    };
  }, [sessao, veCusto]);
  const dependenciasDosPrecos = useMemo(() => dependenciasDePrecos(sessao, () => setIsEventModalOpen(true)), [sessao]);

  const dependenciasDeProdutos = useDependenciasDeProdutos(sessao);

  // As abas de uma seção (F5-T05.a): as declaradas pelos módulos, a ativa pela URL (ou a última, ou a 1ª).
  const tamanhoDaColecao = (colecao: string) => {
    const valor: unknown = (dados as Readonly<Record<string, unknown>>)[colecao];
    return Array.isArray(valor) ? valor.length : undefined;
  };
  const abasDe = (secao: Secao): AbasDaSecao | null => {
    const abas = abasDaSecao(secao, tamanhoDaColecao);
    const primeira = abas[0];
    if (!primeira) return null;
    const pedida = subs[secao];
    return {
      abas,
      ativa: pedida && abas.some((a) => a.sub === pedida) ? pedida : primeira.sub,
      irPara: (sub) => navegar(caminhoDaSecao(onde, secao, sub)),
    };
  };

  const origensDoModal = useMemo(() => origensDaTelaV1(events), [events]);
  const depositosDoModal = useMemo(() => depositosDaTelaV1(deposits), [deposits]);

  return (
    <div className={css.shell}>
      {/* Topo / Navbar */}
      <Navbar
        secaoAtual={secaoAtual}
        irParaSecao={irParaSecao}
        events={events}
        currentEventId={currentEventId}
        setCurrentEventId={setCurrentEventId}
        onOpenNewEventModal={() => setIsEventModalOpen(true)}
        user={user}
        isHeaderHidden={isHeaderHidden}
      />

      {/* Conteúdo Principal de acordo com a Aba */}
      <main className={css.conteudo}>
        {avisosDaSituacao.length > 0 && (
          <output className={css.avisoSituacao}>
            {avisosDaSituacao.map((a) => t(`shell.situacao.${a}`)).join(' ')}
          </output>
        )}
        <ProvedorDoLayout valor={layout}>
          <ProvedorDoPdv valor={dependenciasDoPdv}>
            <ProvedorDoHistorico valor={dependenciasDoHistorico}>
              <ProvedoresDePrecos valor={dependenciasDosPrecos}>
                <ProvedorDoCatalogo valor={dependenciasDeProdutos.catalogo}>
                  <ProvedorDoEstoque valor={dependenciasDeProdutos.estoque}>
                    <ProvedorDeSlots valor={SLOTS_DECLARADOS}>
                      {SECOES_DECLARADAS.map((s) => {
                        const Tela = s.Tela ?? telaDoModulo(s.id);
                        const abas = abasDe(s.id);
                        const tela = Tela ? <Tela /> : null;
                        return (
                          visitadas.includes(s.id) && (
                            <Activity key={s.id} mode={modo(s.id)}>
                              <ErrorBoundary secao={t(s.rotulo)}>
                                <Suspense fallback={<TelaDeCarregamento />}>
                                  {abas ? <ProvedorDasAbas valor={abas}>{tela}</ProvedorDasAbas> : tela}
                                </Suspense>
                              </ErrorBoundary>
                            </Activity>
                          )
                        );
                      })}
                    </ProvedorDeSlots>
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
        origens={origensDoModal}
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
