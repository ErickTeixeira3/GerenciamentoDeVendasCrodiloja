// Script de administração de empresas e lojas (F8-T09 e F8-T10; D-56, D-59, D-73).
//
// Operações:
//   - criar-empresa: cria empresa + Uso/atual + Alertas + 1ª loja + titular + inicializadores de todos os módulos.
//   - encerrar-empresa: altera `situacao` da empresa para `encerrada` (com versão, auditoria, backup e confirmação na produção).
//
// Uso: npm run admin:empresa -- criar-empresa --env emulator --empresa <id> --nome <nome> --titular <uid> --loja <nome> [--aplicar]
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';

import { COLECOES_DECLARADAS, MODULOS_DE_DADOS } from '@app/modulos';
import { PLANO_INTERNO, type PlanoDef } from '@plataforma/assinatura/assinatura';
import { ehIdDeDocumento } from '@plataforma/dominio/ids';
import { criarCriadorDeEmpresaV2 } from '@modulos/empresa/publico/infra';
import { criarContadorDeUsoV2 } from '@plataforma/infra/contadorDeUso';
import { criarFonteEmMemoria } from '@plataforma/infra/fonteDeDados';
import { criarContadoresV2 } from '@plataforma/infra/repositorioBaseV2';
import { criarBancoEmMemoria } from '@plataforma/infra/unidadeDeTrabalho/memoria';
import {
  COLECAO_DE_AUDITORIA,
  COLECAO_DE_EMPRESAS,
  COLECAO_DE_LOJAS,
  COLECAO_DE_MEMBROS,
  COLECAO_DOS_ALERTAS,
  COLECAO_DO_USO_ATUAL,
  COLECAO_DO_USO_DO_MES,
} from '@plataforma/modulo.dados';
import { chaveDaColecao, criarRegistroDeColecoes } from '@plataforma/registros/colecoes';
import { criarInicializadores } from '@plataforma/registros/inicializadores';

import { abrirDestinoNoEmulador, abrirDestinoNaHomologacao, abrirDestinoNaProducao } from '../ops/lib/destinos.mjs';
import { nomeNoProjeto } from '../ops/lib/documentos.mjs';
import { RAIZ_DO_REPOSITORIO } from '../ops/lib/pastas.mjs';
import { conferirBackupAntes } from '../ops/lib/travaDaProducao.mjs';

const CHAVES_DA_EMPRESA = {
  empresas: chaveDaColecao(COLECAO_DE_EMPRESAS),
  lojas: chaveDaColecao(COLECAO_DE_LOJAS),
  membros: chaveDaColecao(COLECAO_DE_MEMBROS),
  usoAtual: chaveDaColecao(COLECAO_DO_USO_ATUAL),
  usoDoMes: chaveDaColecao(COLECAO_DO_USO_DO_MES),
  alertas: chaveDaColecao(COLECAO_DOS_ALERTAS),
  auditoria: chaveDaColecao(COLECAO_DE_AUDITORIA),
};

export interface ParametrosEmpresaScript {
  readonly acao: string;
  readonly env: 'emulator' | 'hml' | 'prod';
  readonly empresaId: string;
  readonly nome: string;
  readonly titularUid: string;
  readonly titularNome: string;
  readonly lojaId: string;
  readonly nomeDaLoja: string;
  readonly aplicar: boolean;
  readonly confirmar: string;
  readonly backupAntes?: string | undefined;
}

export function interpretarArgsEmpresa(argv: readonly string[]): ParametrosEmpresaScript {
  const args = new Map<string, string>();
  const flags = new Set<string>();
  const pos: string[] = [];
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i] ?? '';
    if (a.startsWith('--')) {
      const prox = argv[i + 1];
      if (prox !== undefined && !prox.startsWith('--')) {
        args.set(a, prox);
        i += 1;
      } else {
        flags.add(a);
      }
    } else {
      pos.push(a);
    }
  }
  const env = args.get('--env') ?? 'emulator';
  if (env !== 'emulator' && env !== 'hml' && env !== 'prod') {
    throw new Error(`Ambiente inválido: "${env}". Use emulator, hml ou prod.`);
  }
  return {
    acao: pos[0] ?? '',
    env,
    empresaId: args.get('--empresa') ?? '',
    nome: args.get('--nome') ?? '',
    titularUid: args.get('--titular') ?? '',
    titularNome: args.get('--titular-nome') ?? 'Titular',
    lojaId: args.get('--loja-id') ?? 'principal',
    nomeDaLoja: args.get('--loja') ?? 'Principal',
    aplicar: flags.has('--aplicar') || Boolean(args.get('--confirmar')),
    confirmar: args.get('--confirmar') ?? '',
    backupAntes: args.get('--backup-antes'),
  };
}

export function codigoConfirmacaoEmpresa(resumo: Record<string, unknown>): string {
  return crypto.createHash('sha256').update(JSON.stringify(resumo)).digest('hex').slice(0, 8).toUpperCase();
}

export function valorParaRest(v: unknown): Record<string, unknown> {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(valorParaRest) } };
  const fields: Record<string, unknown> = {};
  for (const [k, val] of Object.entries(v as Record<string, unknown>)) fields[k] = valorParaRest(val);
  return { mapValue: { fields } };
}

export function documentoParaRest(dados: Record<string, unknown>): Record<string, unknown> {
  const fields: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(dados)) fields[k] = valorParaRest(v);
  return fields;
}

/**
 * Os documentos v2 iniciais de uma empresa nova. F11-T07.b (AF-09): é a mesma criação do app
 * (`criarCriadorDeEmpresaV2`, com os inicializadores dos módulos, D-73), rodada num banco em memória; o resultado é
 * gravado num commit só, com `exists: false` em cada documento: ou a empresa inteira é criada, ou nada.
 */
export async function planejarCriacaoDeEmpresa(
  params: Pick<ParametrosEmpresaScript, 'empresaId' | 'nome' | 'titularUid' | 'titularNome' | 'lojaId' | 'nomeDaLoja'>,
  plano: PlanoDef = PLANO_INTERNO,
  agora = new Date(),
  autorUid = 'script-admin',
): Promise<{ readonly caminho: string; readonly dados: Record<string, unknown> }[]> {
  if (!ehIdDeDocumento(params.empresaId) || !ehIdDeDocumento(params.lojaId)) {
    throw new Error('empresaId ou lojaId inválido.');
  }
  const relogio = { agora: () => agora };
  const banco = criarBancoEmMemoria(relogio);
  const inicializadores = criarInicializadores();
  for (const m of MODULOS_DE_DADOS) {
    for (const [i, init] of (m.inicializadores ?? []).entries())
      inicializadores.registrar(`${m.id}.${init.escopo}.${i}`, init);
  }
  inicializadores.congelar();
  let sequencia = 0;
  const criador = criarCriadorDeEmpresaV2({
    fonteDeDados: criarFonteEmMemoria(banco, criarRegistroDeColecoes(COLECOES_DECLARADAS)),
    geradorDeId: { novoId: () => `script-${++sequencia}` },
    relogio,
    uid: () => autorUid,
    appVersao: 'script-admin',
    origem: 'script',
    chaves: CHAVES_DA_EMPRESA,
    inicializadores,
    criarContadorDeUso: (fusoHorario) =>
      criarContadorDeUsoV2({
        usoAtual: criarContadoresV2(CHAVES_DA_EMPRESA.usoAtual),
        usoDoMes: criarContadoresV2(CHAVES_DA_EMPRESA.usoDoMes),
        fusoHorario,
      }),
  });
  const r = await criador.criarEmpresa(params, 'interno', plano, 1);
  if (!r.ok) throw new Error(`Criação recusada: ${r.erro.codigo}`);
  return banco.caminhos().map((caminho) => ({ caminho, dados: banco.ler(caminho) ?? {} }));
}

export async function executarScriptEmpresa(
  argv: readonly string[],
  opcoes: {
    conferirBackup?: typeof conferirBackupAntes;
    destino?: Awaited<ReturnType<typeof abrirDestinoNoEmulador>>;
    agora?: Date;
  } = {},
) {
  const params = interpretarArgsEmpresa(argv);
  const sair = (msg: string): never => {
    throw new Error(msg);
  };
  if (params.acao !== 'criar-empresa' && params.acao !== 'encerrar-empresa') {
    sair(`Ação inválida: "${params.acao}". Use criar-empresa ou encerrar-empresa.`);
  }
  if (!params.empresaId) sair('Informe --empresa <empresaId>.');

  const destino =
    opcoes.destino ??
    (params.env === 'emulator'
      ? await abrirDestinoNoEmulador()
      : params.env === 'hml'
        ? await abrirDestinoNaHomologacao(RAIZ_DO_REPOSITORIO)
        : await abrirDestinoNaProducao(RAIZ_DO_REPOSITORIO));

  const backupDesc =
    params.env === 'prod' && (params.aplicar || params.backupAntes)
      ? (opcoes.conferirBackup ?? conferirBackupAntes)(params.backupAntes, sair)
      : (params.backupAntes ?? null);

  const codigo = codigoConfirmacaoEmpresa({
    acao: params.acao,
    env: params.env,
    projeto: destino.projeto,
    empresaId: params.empresaId,
    backupAntes: backupDesc,
  });

  if (params.env === 'prod' && params.aplicar && params.confirmar.toUpperCase() !== codigo) {
    sair(`Produção exige --backup-antes <pasta> e --confirmar ${codigo} (protocolo AGENTS.md §6).`);
  }

  if (params.acao === 'criar-empresa') {
    if (!params.nome || !params.titularUid) sair('Informe --nome <nome> e --titular <uid>.');
    const docs = await planejarCriacaoDeEmpresa(params);
    if (!params.aplicar) {
      return {
        ok: true,
        simulado: true,
        codigo,
        documentos: docs.length,
        mensagem: `[SIMULAÇÃO] Criaria ${docs.length} docs para ${params.empresaId} em ${destino.descricao}.`,
      };
    }
    const writes = docs.map((d) => ({
      update: { name: nomeNoProjeto(destino.projeto, d.caminho), fields: documentoParaRest(d.dados) },
      currentDocument: { exists: false },
    }));
    const permitidos = new Set(docs.map((d) => d.caminho));
    const r = await destino.gravar(writes, permitidos);
    if (r.status !== 200) sair(`Falha ao criar empresa: HTTP ${r.status}`);
    return {
      ok: true,
      simulado: false,
      documentos: docs.length,
      mensagem: `Empresa ${params.empresaId} criada (${docs.length} docs) em ${destino.descricao}.`,
    };
  }

  // encerrar-empresa
  const caminho = `Empresas/${params.empresaId}`;
  const leitura = await destino.ler('GET', `${destino.raiz}/documents/${caminho}`);
  if (leitura.status !== 200) sair(`Empresa ${params.empresaId} não encontrada em ${destino.descricao}.`);
  if (!params.aplicar) {
    return {
      ok: true,
      simulado: true,
      codigo,
      mensagem: `[SIMULAÇÃO] Encerraria empresa ${params.empresaId} em ${destino.descricao}.`,
    };
  }
  const agora = opcoes.agora ?? new Date();
  const versaoAtual = Number(leitura.json.fields?.versao?.integerValue ?? 1);
  const novaVersao = versaoAtual + 1;
  const situacaoAnterior = leitura.json.fields?.situacao?.stringValue ?? 'ativa';
  const fields = {
    ...leitura.json.fields,
    situacao: { stringValue: 'encerrada' },
    versao: { integerValue: String(novaVersao) },
    atualizadoEm: { timestampValue: agora.toISOString() },
    atualizadoPorUid: { stringValue: 'script-admin' },
  };
  const audId = `Empresa-${params.empresaId}-${novaVersao}`;
  const caminhoAud = `Empresas/${params.empresaId}/Auditoria/${audId}`;
  const audDados = documentoParaRest({
    uid: 'script-admin',
    em: agora,
    schemaVersao: 2,
    entidade: 'Empresa',
    entidadeId: params.empresaId,
    lojaId: null,
    acao: 'encerrar',
    evento: 'SituacaoDaEmpresaAlterada',
    versao: novaVersao,
    appVersao: 'script-admin',
    origem: 'script',
    resumo: `Empresa ${params.empresaId} encerrada por script`,
    alteracoes: { situacao: { antes: situacaoAnterior, depois: 'encerrada' } },
    estoqueDelta: null,
    dia: null,
  });
  const writes = [
    {
      update: { name: nomeNoProjeto(destino.projeto, caminho), fields },
      currentDocument: { updateTime: leitura.json.updateTime },
    },
    {
      update: { name: nomeNoProjeto(destino.projeto, caminhoAud), fields: audDados },
      currentDocument: { exists: false },
    },
  ];
  const r = await destino.gravar(writes, new Set([caminho, caminhoAud]));
  if (r.status !== 200) sair(`Falha ao encerrar empresa: HTTP ${r.status}`);
  return { ok: true, simulado: false, mensagem: `Empresa ${params.empresaId} encerrada em ${destino.descricao}.` };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  executarScriptEmpresa(process.argv.slice(2))
    .then((res) => {
      console.log(res.mensagem);
      if (res.simulado && res.codigo) console.log(`Código de confirmação: ${res.codigo}`);
    })
    .catch((erro) => {
      console.error(erro instanceof Error ? erro.message : String(erro));
      process.exit(1);
    });
}
