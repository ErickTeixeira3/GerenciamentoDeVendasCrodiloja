// Repositório v2 do painel da plataforma (F8-T08, F8-T12): planos versionados, empresas, situação/assinatura,
// registro de `AcessoDaPlataforma` na auditoria da empresa (D-71) e leitura de `ErrosApp`. Desde a F14-T05 (AF-51), uma
// leitura que falha volta com o motivo, e não como acesso negado ou "não existe": o plano não é gravado como novo.
import type { GeradorDeId, Relogio } from '@plataforma/aplicacao/portas';
import type { LeitorDeErrosApp } from '@plataforma/aplicacao/registradorDeErros';
import { horaDoServidor, type Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { idDaAuditoria } from '@plataforma/dominio/auditoria';
import { dataDoInstante } from '@plataforma/dominio/datas';
import {
  comoErroApp,
  erroApp,
  exigirExistente,
  falha,
  resultadoDe,
  sucesso,
  type Result,
} from '@plataforma/dominio/erros';
import type { FonteDeDados } from '@plataforma/infra/fonteDeDados';
import { criarEntidadesV2, gravarEConfirmar, SCHEMA_VERSAO_GRAVADA } from '@plataforma/infra/repositorioBaseV2';

import {
  montarDadosDoPlano,
  PLANO_INTERNO,
  resolverAssinatura,
  type EntradaDePlano,
  type Limites,
  type PlanoCadastrado,
  type Recursos,
} from '../aplicacao/planos';
import { ehSituacaoValida, validarMotivoDeAcesso, type SituacaoValida } from '../dominio/acessoPlataforma';

export interface EmpresaDoAdmin {
  readonly id: string;
  readonly nome: string;
  readonly documento: string | null;
  readonly situacao: string;
  readonly titularUid: string;
  readonly situacaoLojas: Readonly<Record<string, string>>;
  readonly assinatura: {
    readonly planoId: string;
    readonly planoVersao: number;
    readonly limites: Limites;
    readonly recursos: Recursos;
    readonly testeAte: Date | null;
    readonly desde: Date;
  };
  readonly versao: number;
}

export interface ChavesDoAdmin {
  readonly empresas: string;
  readonly planos: string;
  readonly auditoria: string;
}

export interface OperacoesInfraDoAdmin {
  listarEmpresas(): Promise<Result<readonly EmpresaDoAdmin[]>>;
  listarPlanos(): Promise<Result<readonly PlanoCadastrado[]>>;
  salvarPlano(entrada: EntradaDePlano): Promise<Result<PlanoCadastrado>>;
  alterarSituacaoEmpresa(empresaId: string, situacao: SituacaoValida): Promise<Result<void>>;
  alterarPlanoEmpresa(empresaId: string, plano: PlanoCadastrado): Promise<Result<void>>;
  registrarAcessoDaPlataforma(empresaId: string, motivo: string): Promise<Result<void>>;
  listarErrosApp(limite?: number): ReturnType<LeitorDeErrosApp['listar']>;
}

function empresaDeDoc(id: string, d: Dados): EmpresaDoAdmin {
  const a = (d['assinatura'] ?? {}) as Dados;
  return {
    id,
    nome: String(d['nome'] ?? id),
    documento: typeof d['documento'] === 'string' ? d['documento'] : null,
    situacao: String(d['situacao'] ?? 'ativa'),
    titularUid: String(d['titularUid'] ?? ''),
    situacaoLojas: (typeof d['situacaoLojas'] === 'object' && d['situacaoLojas'] !== null
      ? d['situacaoLojas']
      : {}) as Readonly<Record<string, string>>,
    assinatura: {
      planoId: String(a['planoId'] ?? 'interno'),
      planoVersao: Number(a['planoVersao']) || 1,
      limites: (a['limites'] ?? PLANO_INTERNO.limites) as Limites,
      recursos: (a['recursos'] ?? PLANO_INTERNO.recursos) as Recursos,
      testeAte: dataDoInstante(a['testeAte']),
      desde: dataDoInstante(a['desde']) ?? new Date(0),
    },
    versao: Number(d['versao']) || 1,
  };
}

function planoDeDoc(id: string, d: Dados): PlanoCadastrado {
  return {
    id,
    nome: String(d['nome'] ?? id),
    publico: d['publico'] === true,
    limites: (d['limites'] ?? PLANO_INTERNO.limites) as Limites,
    recursos: (d['recursos'] ?? {}) as Recursos,
    testeDias: Number(d['testeDias']) || 0,
    ordem: Number(d['ordem']) || 0,
    versao: Number(d['versao']) || 1,
  };
}

export function criarRepositorioDoAdminV2(deps: {
  readonly fonteDeDados: FonteDeDados;
  readonly errosApp: LeitorDeErrosApp;
  readonly geradorDeId: GeradorDeId;
  readonly relogio: Relogio;
  readonly uid: () => string;
  readonly appVersao: string;
  readonly chaves: ChavesDoAdmin;
}): OperacoesInfraDoAdmin {
  const { chaves } = deps;
  const leitorGlobal = deps.fonteDeDados.leitorGlobal();
  const uowGlobal = deps.fonteDeDados.unidadeGlobal();

  // As operações do admin são da empresa: a sessão dela, sem loja (F14-T02, AF-48).
  const abrirEmpresa = (empresaId: string) => {
    const sessao = deps.fonteDeDados.abrirEmpresa(empresaId);
    const ent = criarEntidadesV2(
      chaves.empresas,
      {
        leitor: sessao.leitor,
        geradorDeId: deps.geradorDeId,
        uid: deps.uid,
        appVersao: deps.appVersao,
        auditoria: chaves.auditoria,
      },
      { entidade: 'Empresa', versionada: false, lojaId: null },
    );
    return { sessao, ent };
  };

  return {
    async listarEmpresas() {
      try {
        const docs = await leitorGlobal.consultarColecao(chaves.empresas, []);
        const lista = docs
          .filter((d) => d.dados['excluido'] !== true)
          .map((d) => empresaDeDoc(d.id, d.dados))
          .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
        return sucesso(lista);
      } catch (causa) {
        return falha(comoErroApp(causa));
      }
    },

    async listarPlanos() {
      try {
        const docs = await leitorGlobal.consultarColecao(chaves.planos, []);
        const lista = docs
          .filter((d) => d.dados['excluido'] !== true)
          .map((d) => planoDeDoc(d.id, d.dados))
          .sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome, 'pt-BR'));
        return sucesso(lista);
      } catch (causa) {
        return falha(comoErroApp(causa));
      }
    },

    async salvarPlano(entrada: EntradaDePlano) {
      const montado = montarDadosDoPlano(entrada);
      if (!montado.ok) return falha(erroApp('dados.invalidos'));
      const lido = await resultadoDe(leitorGlobal.lerDocumento({ colecao: chaves.planos, id: montado.id }));
      if (!lido.ok) return lido;
      const atual = lido.valor;
      const versao = atual ? (Number(atual['versao']) || 1) + 1 : 1;
      const uid = deps.uid();

      const res = await gravarEConfirmar(uowGlobal, (lote) => {
        if (atual) {
          const metadados = { atualizadoEm: horaDoServidor(), atualizadoPorUid: uid, versao };
          lote.atualizarParcial({ colecao: chaves.planos, id: montado.id }, { ...montado.dados, ...metadados });
          lote.criar(
            { colecao: chaves.planos, id: montado.id, versao },
            { ...atual, ...montado.dados, ...metadados, vigenteDesde: horaDoServidor() },
          );
        } else {
          const documento = {
            ...montado.dados,
            criadoEm: horaDoServidor(),
            criadoPorUid: uid,
            atualizadoEm: horaDoServidor(),
            atualizadoPorUid: uid,
            versao: 1,
            schemaVersao: SCHEMA_VERSAO_GRAVADA,
            excluido: false,
            excluidoEm: null,
            excluidoPorUid: null,
          };
          lote.criar({ colecao: chaves.planos, id: montado.id }, documento);
          lote.criar(
            { colecao: chaves.planos, id: montado.id, versao: 1 },
            { ...documento, vigenteDesde: horaDoServidor() },
          );
        }
      });
      if (!res.ok) return res;
      return sucesso({ id: montado.id, ...montado.dados, versao });
    },

    async alterarSituacaoEmpresa(empresaId: string, situacao: SituacaoValida) {
      if (!ehSituacaoValida(situacao)) return falha(erroApp('dados.invalidos'));
      const lido = exigirExistente(
        await resultadoDe(leitorGlobal.lerDocumento({ colecao: chaves.empresas, id: empresaId })),
      );
      if (!lido.ok) return lido;
      const { sessao, ent } = abrirEmpresa(empresaId);
      return gravarEConfirmar(sessao.unidadeDeTrabalho, (lote) => {
        ent.editar(
          lote,
          empresaId,
          lido.valor,
          { situacao },
          {
            acao: 'alterar_situacao',
            evento: 'SituacaoDaEmpresaAlterada',
            resumo: `Situação alterada para ${situacao}`,
          },
        );
      });
    },

    async alterarPlanoEmpresa(empresaId: string, plano: PlanoCadastrado) {
      const lido = exigirExistente(
        await resultadoDe(leitorGlobal.lerDocumento({ colecao: chaves.empresas, id: empresaId })),
      );
      if (!lido.ok) return lido;
      const atual = lido.valor;
      const agora = deps.relogio.agora();
      const assinaturaAtual = (atual['assinatura'] ?? {}) as Dados;
      const testeAteAtual = dataDoInstante(assinaturaAtual['testeAte']);
      const resolvida = resolverAssinatura(plano.id, plano.versao, plano, agora);
      const novaAssinatura = {
        planoId: resolvida.planoId,
        planoVersao: resolvida.planoVersao,
        limites: { ...resolvida.limites },
        recursos: { ...resolvida.recursos },
        testeAte: plano.testeDias > 0 ? (testeAteAtual ?? resolvida.testeAte) : null,
        desde: agora,
      };
      const { sessao, ent } = abrirEmpresa(empresaId);
      return gravarEConfirmar(sessao.unidadeDeTrabalho, (lote) => {
        ent.editar(
          lote,
          empresaId,
          atual,
          { assinatura: novaAssinatura },
          { acao: 'alterar_plano', evento: 'PlanoDaEmpresaAlterado', resumo: `Plano alterado para ${plano.nome}` },
        );
      });
    },

    async registrarAcessoDaPlataforma(empresaId: string, motivo: string) {
      const validado = validarMotivoDeAcesso(motivo);
      if (!validado.ok) return falha(erroApp('dados.invalidos'));
      const sessao = deps.fonteDeDados.abrirEmpresa(empresaId);
      const id = deps.geradorDeId.novoId();
      const auditoriaId = idDaAuditoria('AcessoDaPlataforma', id, 1);
      return gravarEConfirmar(sessao.unidadeDeTrabalho, (lote) => {
        lote.criar(
          { colecao: chaves.auditoria, id: auditoriaId },
          {
            uid: deps.uid(),
            em: horaDoServidor(),
            schemaVersao: SCHEMA_VERSAO_GRAVADA,
            entidade: 'AcessoDaPlataforma',
            entidadeId: id,
            lojaId: null,
            acao: 'acesso_plataforma',
            evento: 'AcessoDaPlataforma',
            versao: 1,
            appVersao: deps.appVersao,
            origem: 'app',
            resumo: validado.motivo,
            alteracoes: null,
            estoqueDelta: null,
            dia: null,
          },
        );
      });
    },

    listarErrosApp: (limite = 100) => deps.errosApp.listar(limite),
  };
}
