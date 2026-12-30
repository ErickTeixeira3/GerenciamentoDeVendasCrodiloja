// Script de administração de empresas e lojas (F8-T09 e F8-T10; D-56, D-59, D-73).
//
// Operações:
//   - criar-empresa: cria empresa + Uso/atual + Alertas + 1ª loja + titular + inicializadores de todos os módulos.
//   - encerrar-empresa: altera `situacao` da empresa para `encerrada` (com versão, auditoria, backup e confirmação na produção).
//
// Uso: npm run admin:empresa -- criar-empresa --env emulator --empresa <id> --nome <nome> --titular <uid> --loja <nome> [--aplicar]
import crypto from 'node:crypto';

import { abrirDestinoNoEmulador, abrirDestinoNaHomologacao, abrirDestinoNaProducao } from '../ops/lib/destinos.mjs';
import { nomeNoProjeto } from '../ops/lib/documentos.mjs';
import { RAIZ_DO_REPOSITORIO } from '../ops/lib/pastas.mjs';
import { conferirBackupAntes } from '../ops/lib/travaDaProducao.mjs';
import { documentoParaRest, planejarCriacaoDeEmpresa } from './lib/criacaoDeEmpresa';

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
  const criar = params.acao === 'criar-empresa';
  if (criar && (!params.nome || !params.titularUid)) sair('Informe --nome <nome> e --titular <uid>.');

  // Os parâmetros e o backup são conferidos antes de abrir o destino (a rede e a credencial).
  const backupDesc =
    params.env === 'prod' && (params.aplicar || params.backupAntes)
      ? (opcoes.conferirBackup ?? conferirBackupAntes)(params.backupAntes, sair)
      : (params.backupAntes ?? null);

  const destino =
    opcoes.destino ??
    (params.env === 'emulator'
      ? await abrirDestinoNoEmulador()
      : params.env === 'hml'
        ? await abrirDestinoNaHomologacao(RAIZ_DO_REPOSITORIO)
        : await abrirDestinoNaProducao(RAIZ_DO_REPOSITORIO));

  // O código cobre tudo o que será gravado: com outro titular ou outra loja, é preciso confirmar de novo.
  const codigo = codigoConfirmacaoEmpresa({
    acao: params.acao,
    env: params.env,
    projeto: destino.projeto,
    empresaId: params.empresaId,
    ...(criar && {
      nome: params.nome,
      titularUid: params.titularUid,
      titularNome: params.titularNome,
      lojaId: params.lojaId,
      nomeDaLoja: params.nomeDaLoja,
    }),
    backupAntes: backupDesc,
  });

  if (params.env === 'prod' && params.aplicar && params.confirmar.toUpperCase() !== codigo) {
    sair(`Produção exige --backup-antes <pasta> e --confirmar ${codigo} (protocolo AGENTS.md §6).`);
  }

  // A trava da escrita confere o nome completo de cada documento.
  const nomeDe = (caminho: string) => nomeNoProjeto(destino.projeto, caminho);

  if (criar) {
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
      update: { name: nomeDe(d.caminho), fields: documentoParaRest(d.dados) },
      currentDocument: { exists: false },
    }));
    const permitidos = new Set(docs.map((d) => nomeDe(d.caminho)));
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
      update: { name: nomeDe(caminho), fields },
      currentDocument: { updateTime: leitura.json.updateTime },
    },
    {
      update: { name: nomeDe(caminhoAud), fields: audDados },
      currentDocument: { exists: false },
    },
  ];
  const r = await destino.gravar(writes, new Set([nomeDe(caminho), nomeDe(caminhoAud)]));
  if (r.status !== 200) sair(`Falha ao encerrar empresa: HTTP ${r.status}`);
  return { ok: true, simulado: false, mensagem: `Empresa ${params.empresaId} encerrada em ${destino.descricao}.` };
}

/** O comando: `npm run admin:empresa`, pelo `scripts/modelo/executar.mjs`, que mostra o erro e sai com 1. */
export async function principal(argumentos: string[]): Promise<number> {
  const r = await executarScriptEmpresa(argumentos);
  console.log(r.mensagem);
  if (r.simulado && r.codigo) console.log(`Código de confirmação: ${r.codigo}`);
  return 0;
}
