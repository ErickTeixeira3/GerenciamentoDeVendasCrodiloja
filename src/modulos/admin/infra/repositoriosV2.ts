// Repositório v2 do painel da plataforma (F8-T08, F8-T12): lista os planos, as empresas e os `ErrosApp`, e liga as portas
// dos casos de uso de `aplicacao/operacoesDoAdmin.ts` (F15-T05.h, AF-75): a gravação do plano com a versão dele e o
// registro de `AcessoDaPlataforma` na auditoria da empresa (D-71). Desde a F14-T05 (AF-51), uma leitura que falha volta
// com o motivo. Desde a F14-T07.d (AF-53), a empresa é lida pelo `empresaDoDocumento` da plataforma.
import { gravarNoLote } from '@plataforma/aplicacao/documentosV2';
import type { GeradorDeId, Relogio } from '@plataforma/aplicacao/portas';
import type { LeitorDeErrosApp } from '@plataforma/aplicacao/registradorDeErros';
import { horaDoServidor, type Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { idDaAuditoria } from '@plataforma/dominio/auditoria';
import { comoErroApp, falha, resultadoDe, sucesso } from '@plataforma/dominio/erros';
import { recusarVersaoNova } from '@plataforma/infra/documentoDeVersaoNova';
import type { FonteDeDados } from '@plataforma/infra/fonteDeDados';
import { empresaDoDocumento } from '@plataforma/infra/empresaGravada';
import { criarEntidadesV2, SCHEMA_VERSAO_GRAVADA } from '@plataforma/infra/repositorioBaseV2';

import type { RepositorioDoAdmin } from '../aplicacao/admin';
import {
  alterarPlanoEmpresa,
  alterarSituacaoEmpresa,
  registrarAcessoDaPlataforma,
  salvarPlano,
  type DependenciasDoAdmin,
} from '../aplicacao/operacoesDoAdmin';
import { PLANO_INTERNO, type Limites, type PlanoCadastrado, type Recursos } from '../aplicacao/planos';

export interface ChavesDoAdmin {
  readonly empresas: string;
  readonly planos: string;
  readonly auditoria: string;
}

/** O painel sem o criador de empresa, que é do módulo empresa. */
export type OperacoesInfraDoAdmin = Omit<RepositorioDoAdmin, 'criadorDeEmpresa'>;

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

  const operacoes: DependenciasDoAdmin = {
    relogio: deps.relogio,
    async lerEmpresa(empresaId) {
      const lido = await resultadoDe(leitorGlobal.lerDocumento({ colecao: chaves.empresas, id: empresaId }));
      if (!lido.ok) return lido;
      return sucesso(lido.valor ? { documento: lido.valor, empresa: empresaDoDocumento(empresaId, lido.valor) } : null);
    },
    // As operações do admin são da empresa: a sessão dela, sem loja (F14-T02, AF-48).
    abrirEmpresa(empresaId) {
      const { leitor, unidadeDeTrabalho } = deps.fonteDeDados.abrirEmpresa(empresaId);
      return {
        unidadeDeTrabalho,
        empresas: criarEntidadesV2(
          chaves.empresas,
          {
            leitor,
            geradorDeId: deps.geradorDeId,
            uid: deps.uid,
            appVersao: deps.appVersao,
            auditoria: chaves.auditoria,
          },
          { entidade: 'Empresa', versionada: false, lojaId: null },
        ),
        registrarAcesso(escritas, motivo) {
          const id = deps.geradorDeId.novoId();
          escritas.criar(
            { colecao: chaves.auditoria, id: idDaAuditoria('AcessoDaPlataforma', id, 1) },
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
              resumo: motivo,
              alteracoes: null,
              estoqueDelta: null,
              dia: null,
            },
          );
        },
      };
    },
    planos: {
      ler: (id) => resultadoDe(leitorGlobal.lerDocumento({ colecao: chaves.planos, id })),
      // `Planos` não tem auditoria própria (não é de uma empresa): só os metadados e `Versoes/{versao}`.
      async gravar(id, dados, anterior) {
        const versao = anterior ? (Number(anterior['versao']) || 1) + 1 : 1;
        const uid = deps.uid();
        const atualizacao = { atualizadoEm: horaDoServidor(), atualizadoPorUid: uid, versao };
        const criacao = {
          criadoEm: horaDoServidor(),
          criadoPorUid: uid,
          schemaVersao: SCHEMA_VERSAO_GRAVADA,
          excluido: false,
          excluidoEm: null,
          excluidoPorUid: null,
        };
        const alvo = { colecao: chaves.planos, id };
        const gravado = await gravarNoLote(uowGlobal, (lote) => {
          if (anterior) {
            recusarVersaoNova(alvo, anterior);
            lote.atualizarParcial(alvo, { ...dados, ...atualizacao });
          } else lote.criar(alvo, { ...dados, ...criacao, ...atualizacao });
          lote.criar(
            { ...alvo, versao },
            { ...(anterior ?? criacao), ...dados, ...atualizacao, vigenteDesde: horaDoServidor() },
          );
        });
        return gravado.ok ? sucesso(versao) : gravado;
      },
    },
  };

  return {
    async listarEmpresas() {
      try {
        const docs = await leitorGlobal.consultarColecao(chaves.empresas, []);
        const lista = docs
          .filter((d) => d.dados['excluido'] !== true)
          .map((d) => empresaDoDocumento(d.id, d.dados))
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

    salvarPlano: (entrada) => salvarPlano(operacoes, entrada),
    alterarSituacaoEmpresa: (empresaId, situacao) => alterarSituacaoEmpresa(operacoes, empresaId, situacao),
    alterarPlanoEmpresa: (empresaId, plano) => alterarPlanoEmpresa(operacoes, empresaId, plano),
    registrarAcessoDaPlataforma: (empresaId, motivo) => registrarAcessoDaPlataforma(operacoes, empresaId, motivo),

    listarErrosApp: (limite = 100) => deps.errosApp.listar(limite),
  };
}
