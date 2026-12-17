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
import { resolverPermissoes } from '@plataforma/acesso/acesso';
import { PLANO_INTERNO, type PlanoDef } from '@plataforma/assinatura/assinatura';
import { ehIdDeDocumento } from '@plataforma/dominio/ids';
import {
  DIAS_ALERTA_VALIDADE_PADRAO,
  montarDadosNovaEmpresa,
  montarDadosNovaLoja,
  montarUsoInicial,
} from '@modulos/empresa/publico/aplicacao';
import { criarRegistroDeColecoes } from '@plataforma/registros/colecoes';
import { criarInicializadores, documentosIniciais } from '@plataforma/registros/inicializadores';
import { criarCaminhos } from '@plataforma/tenancy/caminhos';

import { abrirDestinoNoEmulador, abrirDestinoNaHomologacao, abrirDestinoNaProducao } from '../ops/lib/destinos.mjs';
import { nomeNoProjeto } from '../ops/lib/documentos.mjs';
import { RAIZ_DO_REPOSITORIO } from '../ops/lib/pastas.mjs';
import { conferirBackupAntes } from '../ops/lib/travaDaProducao.mjs';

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

/** Gera todos os documentos v2 iniciais de uma empresa nova usando os inicializadores dos módulos (D-73). */
export function planejarCriacaoDeEmpresa(
  params: Pick<ParametrosEmpresaScript, 'empresaId' | 'nome' | 'titularUid' | 'titularNome' | 'lojaId' | 'nomeDaLoja'>,
  plano: PlanoDef = PLANO_INTERNO,
  agora = new Date(),
  autorUid = 'script-admin',
): { readonly caminho: string; readonly dados: Record<string, unknown> }[] {
  if (!ehIdDeDocumento(params.empresaId) || !ehIdDeDocumento(params.lojaId)) {
    throw new Error('empresaId ou lojaId inválido.');
  }
  const registro = criarRegistroDeColecoes(COLECOES_DECLARADAS);
  const caminhos = criarCaminhos(
    { tipo: 'empresas' },
    { empresaId: params.empresaId, lojaId: params.lojaId },
    registro,
  );
  const meta = {
    criadoEm: agora,
    criadoPorUid: autorUid,
    atualizadoEm: agora,
    atualizadoPorUid: autorUid,
    versao: 1,
    schemaVersao: 2,
    excluido: false,
    excluidoEm: null,
    excluidoPorUid: null,
  };
  const { dados: empDados } = montarDadosNovaEmpresa(params, 'interno', plano, 1, agora);
  const lojaDados = montarDadosNovaLoja({ lojaId: params.lojaId, nome: params.nomeDaLoja });
  const perms = resolverPermissoes('titular', {});

  const inicializadores = criarInicializadores();
  for (const m of MODULOS_DE_DADOS) {
    for (const [i, init] of (m.inicializadores ?? []).entries())
      inicializadores.registrar(`${m.id}.${init.escopo}.${i}`, init);
  }
  inicializadores.congelar();
  const docsEmp = documentosIniciais(inicializadores, 'empresa', {
    empresaId: params.empresaId,
    lojaId: params.lojaId,
    primeiraLoja: true,
  });
  const docsLoja = documentosIniciais(inicializadores, 'loja', {
    empresaId: params.empresaId,
    lojaId: params.lojaId,
    primeiraLoja: true,
  });

  const audScript = (
    entidade: string,
    entidadeId: string,
    versao: number,
    acao: string,
    evento: string | null,
    resumo: string,
  ) => ({
    caminho: caminhos.documento('empresa/Auditoria', `${entidade}-${entidadeId}-${versao}`),
    dados: {
      uid: autorUid,
      em: agora,
      schemaVersao: 2,
      entidade,
      entidadeId,
      lojaId: null,
      acao,
      evento,
      versao,
      appVersao: 'script-admin',
      origem: 'script',
      resumo,
      alteracoes: null,
      estoqueDelta: null,
      dia: null,
    },
  });

  const depositosCriados = docsEmp.filter((d) => d.contadorDoPlano === 'depositos').length;
  const docs: { caminho: string; dados: Record<string, unknown> }[] = [
    { caminho: caminhos.documento('global/Empresas', params.empresaId), dados: { ...meta, ...empDados } },
    audScript('Empresa', params.empresaId, 1, 'criar', 'EmpresaCriada', `Empresa ${empDados.nome}`),
    {
      caminho: caminhos.documento('empresa/Uso/atual'),
      dados: {
        ...montarUsoInicial(),
        lojas: 1,
        membros: 1,
        depositos: depositosCriados,
        atualizadoEm: agora,
        ultimaOperacao: `Empresa-${params.empresaId}-1`,
        schemaVersao: 2,
      },
    },
    {
      caminho: caminhos.documento('empresa/Configuracoes/alertas'),
      dados: { ...meta, validade: { ativo: false, diasAntecedencia: DIAS_ALERTA_VALIDADE_PADRAO } },
    },
    { caminho: caminhos.documento('empresa/Lojas', params.lojaId), dados: { ...meta, ...lojaDados } },
    {
      caminho: caminhos.documento('empresa/Membros', params.titularUid),
      dados: {
        ...meta,
        uid: params.titularUid,
        nome: params.titularNome,
        papelEmpresa: 'titular',
        lojas: {},
        permissoes: { empresa: [...perms.empresa], lojas: {} },
        ativo: true,
      },
    },
  ];

  for (const item of [...docsEmp, ...docsLoja]) {
    const caminho = item.porDocumento ? caminhos.documento(item.colecao) : caminhos.documento(item.colecao, item.id);
    if (item.tipoDoc === 'contador') {
      const entNome = item.entidade ?? item.modulo;
      docs.push(audScript(entNome, item.id, 1, 'inicializar', null, `Inicialização ${item.modulo}`));
      docs.push({
        caminho,
        dados: {
          ...item.dados,
          atualizadoEm: agora,
          ultimaOperacao: `${entNome}-${item.id}-1`,
          schemaVersao: 2,
        },
      });
    } else {
      const docCompleto = { ...meta, ...item.dados };
      docs.push({ caminho, dados: docCompleto });
      if (item.versionada) {
        const caminhoV1 = caminhos.versao(item.colecao, item.porDocumento ? undefined : item.id, 1);
        docs.push({ caminho: caminhoV1, dados: { ...docCompleto, vigenteDesde: agora } });
      }
    }
  }
  return docs;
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
    const docs = planejarCriacaoDeEmpresa(params);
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
