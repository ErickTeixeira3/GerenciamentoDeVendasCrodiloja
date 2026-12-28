// Composição dos serviços da Fase 8 (F8-T01, F8-T08 a F8-T13): equipe, convites, empresa, admin, errosApp e termos.
// Mantido separado de `composicao.ts` para preservar o limite de linhas (DoD-13).
import { criarAcessosDaPlataforma } from './acessosDaPlataforma';
import type { RepositorioDoAdmin } from '@modulos/admin/publico/aplicacao';
import { criarRepositorioDoAdminV2 } from '@modulos/admin/publico/infra';
import { criarCriadorDeEmpresaV2, criarRepositorioDaEmpresaV2 } from '@modulos/empresa/publico/infra';
import { criarAceiteDeConvitePublico, criarRepositorioDeEquipeV2 } from '@modulos/equipe/publico/infra';
import type { ArmazenamentoLocal } from '@plataforma/aplicacao/armazenamentoLocal';
import type { Autenticacao } from '@plataforma/aplicacao/autenticacao';
import type { GeradorDeId, Relogio } from '@plataforma/aplicacao/portas';
import { criarContadorDeUsoV2 } from '@plataforma/infra/contadorDeUso';
import { criarRepositorioDeErrosApp } from '@plataforma/infra/errosApp/repositorio';
import type { FonteDeDados } from '@plataforma/infra/fonteDeDados';
import { criarContadoresV2 } from '@plataforma/infra/repositorioBaseV2';
import type { ContextoDoRepositorioV2 } from '@plataforma/infra/repositorioDeTelaV2';
import { criarRepositorioDeUsuario } from '@plataforma/infra/usuario/repositorio';
import {
  COLECAO_DE_AUDITORIA,
  COLECAO_DE_CONVITES,
  COLECAO_DE_EMPRESAS,
  COLECAO_DE_ERROS,
  COLECAO_DE_LOJAS,
  COLECAO_DE_MEMBROS,
  COLECAO_DE_PLANOS,
  COLECAO_DE_USUARIOS,
  COLECAO_DOS_ALERTAS,
  COLECAO_DO_USO_ATUAL,
  COLECAO_DO_USO_DO_MES,
} from '@plataforma/modulo.dados';
import { chaveDaColecao, type DeclaracaoDeColecao } from '@plataforma/registros/colecoes';
import type { Inicializador } from '@plataforma/registros/inicializadores';
import type { Registro } from '@plataforma/registros/registro';

const CHAVES_EMPRESA = {
  empresas: chaveDaColecao(COLECAO_DE_EMPRESAS),
  lojas: chaveDaColecao(COLECAO_DE_LOJAS),
  membros: chaveDaColecao(COLECAO_DE_MEMBROS),
  usoAtual: chaveDaColecao(COLECAO_DO_USO_ATUAL),
  usoDoMes: chaveDaColecao(COLECAO_DO_USO_DO_MES),
  alertas: chaveDaColecao(COLECAO_DOS_ALERTAS),
  auditoria: chaveDaColecao(COLECAO_DE_AUDITORIA),
};

const CHAVES_EQUIPE = {
  membros: CHAVES_EMPRESA.membros,
  convites: chaveDaColecao(COLECAO_DE_CONVITES),
  lojas: CHAVES_EMPRESA.lojas,
};

export function criarServicosGlobaisF8(deps: {
  readonly fonteDeDados: FonteDeDados;
  readonly autenticacao: Autenticacao;
  readonly relogio: Relogio;
  readonly geradorDeId: GeradorDeId;
  readonly armazenamento: ArmazenamentoLocal;
  readonly appVersao: string;
  readonly inicializadores: Registro<Inicializador>;
}) {
  const leitorGlobal = deps.fonteDeDados.leitorGlobal();
  const uowGlobal = deps.fonteDeDados.unidadeGlobal();
  const uid = () => deps.autenticacao.contaAtual()?.uid ?? '';

  const errosApp = criarRepositorioDeErrosApp({
    colecao: chaveDaColecao(COLECAO_DE_ERROS),
    leitor: leitorGlobal,
    unidadeDeTrabalho: uowGlobal,
    autenticacao: deps.autenticacao,
    relogio: deps.relogio,
    armazenamento: deps.armazenamento,
    appVersao: deps.appVersao,
  });

  const usuario = criarRepositorioDeUsuario(chaveDaColecao(COLECAO_DE_USUARIOS), leitorGlobal, uowGlobal);

  /** Com o fuso da loja; sem ele, o contador da empresa, que não conta as vendas do mês (F14-T02, AF-48). */
  const criarContador = (fusoHorario?: string) =>
    criarContadorDeUsoV2({
      usoAtual: criarContadoresV2(CHAVES_EMPRESA.usoAtual),
      usoDoMes: criarContadoresV2(CHAVES_EMPRESA.usoDoMes),
      ...(fusoHorario === undefined ? {} : { fusoHorario }),
    });

  const criadorDeEmpresa = criarCriadorDeEmpresaV2({
    fonteDeDados: deps.fonteDeDados,
    geradorDeId: deps.geradorDeId,
    relogio: deps.relogio,
    uid,
    appVersao: deps.appVersao,
    chaves: CHAVES_EMPRESA,
    inicializadores: deps.inicializadores,
    criarContadorDeUso: criarContador,
  });

  const infraAdmin = criarRepositorioDoAdminV2({
    fonteDeDados: deps.fonteDeDados,
    errosApp,
    geradorDeId: deps.geradorDeId,
    relogio: deps.relogio,
    uid,
    appVersao: deps.appVersao,
    chaves: {
      empresas: CHAVES_EMPRESA.empresas,
      planos: chaveDaColecao(COLECAO_DE_PLANOS),
      auditoria: CHAVES_EMPRESA.auditoria,
    },
  });

  // O "Acessar" do painel grava pelo mesmo registro que o gate consulta (F12-T06, AF-20).
  const acessosDaPlataforma = criarAcessosDaPlataforma(
    (empresaId, motivo) => infraAdmin.registrarAcessoDaPlataforma(empresaId, motivo),
    uid,
  );
  const admin: RepositorioDoAdmin = {
    ...infraAdmin,
    criadorDeEmpresa,
    registrarAcessoDaPlataforma: acessosDaPlataforma.registrar,
  };

  const convitePublico = criarAceiteDeConvitePublico({
    // O aceite é da empresa: sem loja inventada, e o contador só conta o membro (F14-T02, AF-48).
    abrirEmpresa: (empresaId) => ({ ...deps.fonteDeDados.abrirEmpresa(empresaId), contadorDeUso: criarContador() }),
    gravacao: { geradorDeId: deps.geradorDeId, uid, appVersao: deps.appVersao, auditoria: CHAVES_EMPRESA.auditoria },
    relogio: deps.relogio,
    chaves: { membros: CHAVES_EQUIPE.membros, convites: CHAVES_EQUIPE.convites },
  });

  return { errosApp, usuario, admin, convitePublico, acessosDaPlataforma };
}

export function criarServicosDaSessaoF8(
  ctxV2: ContextoDoRepositorioV2,
  deps: {
    readonly fonteDeDados: FonteDeDados;
    readonly declaracoes: readonly DeclaracaoDeColecao[];
    readonly inicializadores: Registro<Inicializador>;
    readonly fusoHorario: string;
  },
) {
  return {
    equipe: criarRepositorioDeEquipeV2(ctxV2, CHAVES_EQUIPE),
    empresa: criarRepositorioDaEmpresaV2(ctxV2, {
      fonteDeDados: deps.fonteDeDados,
      chaves: CHAVES_EMPRESA,
      declaracoes: deps.declaracoes,
      inicializadores: deps.inicializadores,
      fusoHorario: deps.fusoHorario,
    }),
  };
}
