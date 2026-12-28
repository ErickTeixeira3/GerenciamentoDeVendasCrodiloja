// Os provedores das telas dos módulos no shell (F14-T02.e; D-62, D-73; plano §4.8; AF-29). Cada tela lê as próprias
// dependências do provedor do módulo dela; quem as monta, a partir da sessão, é o `app/`. Antes, o `AppShell` conhecia
// cada provedor e montava cada dependência; agora ele só envolve as seções com os provedores deste registro, na ordem
// em que foram registrados (`registroDosProvedores.ts`), e um módulo novo entra registrando o seu, sem editar o shell.
import { useMemo, type ComponentType, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { useStore } from 'zustand';

import { ProvedorDoAdmin } from '@modulos/admin/publico/ui';
import type { RepositorioDoAdmin } from '@modulos/admin/publico/aplicacao';
import { ProvedorDoCatalogo } from '@modulos/catalogo/publico/ui';
import { ProvedorDaEmpresa } from '@modulos/empresa/publico/ui';
import { ProvedorDaEquipe } from '@modulos/equipe/publico/ui';
import { ProvedorDoEstoque } from '@modulos/estoque/publico/ui';
import { ProvedorDoHistorico, ProvedorDoPdv } from '@modulos/vendas/publico/ui';
import type { RegistradorDeErros } from '@plataforma/aplicacao/registradorDeErros';
import type { Registro } from '@plataforma/registros/registro';
import { podeNaSessao } from '@plataforma/ui/sessao/store';

import type { ComposicaoDaSessao, EmpresaELoja } from '../composicao';
import { useConexao } from '../providers/conexao';
import { caminhoDaSecao, SECAO_INICIAL } from '../rotas';
import { dependenciasDePdvDaSessao, dependenciasDoHistoricoDaSessao } from './dependenciasDeVendas';
import { dependenciasDePrecos } from './dependenciasDePrecos';
import { useDependenciasDeProdutos } from './dependenciasDeProdutos';
import { ProvedoresDePrecos } from './ProvedoresDePrecos';

/** O que o shell dá a cada provedor: a sessão e o que só ele tem. */
export interface ContextoDoShell {
  readonly sessao: ComposicaoDaSessao;
  readonly onde: EmpresaELoja;
  readonly errosApp: RegistradorDeErros | undefined;
  /** O repositório do admin da plataforma; só existe para ele. */
  readonly admin: RepositorioDoAdmin | undefined;
  /** Abre a gestão das origens (o modal do shell). */
  readonly abrirOrigens: () => void;
}

export interface PropsDoProvedorDoShell {
  readonly contexto: ContextoDoShell;
  readonly children: ReactNode;
}

export interface ProvedorDoShell {
  /** Envolve as telas das seções com as dependências que o módulo lê, montadas a partir do contexto. */
  readonly Provedor: ComponentType<PropsDoProvedorDoShell>;
}

export type ProvedoresDoShell = Registro<ProvedorDoShell>;

export function PdvNoShell({ contexto: { sessao, onde, errosApp }, children }: PropsDoProvedorDoShell) {
  const { online } = useConexao();
  const valor = useMemo(
    () => dependenciasDePdvDaSessao(sessao, onde, online, errosApp),
    [sessao, onde, online, errosApp],
  );
  return <ProvedorDoPdv valor={valor}>{children}</ProvedorDoPdv>;
}

export function HistoricoNoShell({ contexto: { sessao }, children }: PropsDoProvedorDoShell) {
  const veCusto = useStore(sessao.sessao, podeNaSessao('custo.ver'));
  const valor = useMemo(() => dependenciasDoHistoricoDaSessao(sessao, veCusto), [sessao, veCusto]);
  return <ProvedorDoHistorico valor={valor}>{children}</ProvedorDoHistorico>;
}

export function PrecosNoShell({ contexto: { sessao, abrirOrigens }, children }: PropsDoProvedorDoShell) {
  const valor = useMemo(() => dependenciasDePrecos(sessao, abrirOrigens), [sessao, abrirOrigens]);
  return <ProvedoresDePrecos valor={valor}>{children}</ProvedoresDePrecos>;
}

export function ProdutosNoShell({ contexto: { sessao }, children }: PropsDoProvedorDoShell) {
  const { catalogo, estoque } = useDependenciasDeProdutos(sessao);
  return (
    <ProvedorDoCatalogo valor={catalogo}>
      <ProvedorDoEstoque valor={estoque}>{children}</ProvedorDoEstoque>
    </ProvedorDoCatalogo>
  );
}

export function EquipeNoShell({ contexto: { sessao }, children }: PropsDoProvedorDoShell) {
  const valor = useMemo(() => ({ repositorio: sessao.repositorios.equipe }), [sessao]);
  return <ProvedorDaEquipe valor={valor}>{children}</ProvedorDaEquipe>;
}

export function EmpresaNoShell({ contexto: { sessao }, children }: PropsDoProvedorDoShell) {
  const valor = useMemo(() => ({ repositorio: sessao.repositorios.empresa }), [sessao]);
  return <ProvedorDaEmpresa valor={valor}>{children}</ProvedorDaEmpresa>;
}

/** Só o admin da plataforma tem o repositório; sem ele, a seção do admin nem aparece (`soAdmin`). */
export function AdminNoShell({ contexto: { admin }, children }: PropsDoProvedorDoShell) {
  const navegar = useNavigate();
  const valor = useMemo(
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
  return valor ? <ProvedorDoAdmin valor={valor}>{children}</ProvedorDoAdmin> : <>{children}</>;
}

/** Envolve o conteúdo com os provedores, o primeiro registrado por fora. */
export function ComProvedoresDoShell({
  provedores,
  contexto,
  children,
}: {
  readonly provedores: ProvedoresDoShell;
  readonly contexto: ContextoDoShell;
  readonly children: ReactNode;
}) {
  return (
    <>
      {provedores.entradas().reduceRight<ReactNode>(
        (filhos, [id, { Provedor }]) => (
          <Provedor key={id} contexto={contexto}>
            {filhos}
          </Provedor>
        ),
        children,
      )}
    </>
  );
}
