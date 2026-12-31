// Script de administração da plataforma no Firebase Auth (F8-T01 e F8-T07; D-38, D-57, D-70).
//
// Operações:
//   - claim: listar, conceder ou revogar `plataformaAdmin` (F8-T01)
//   - excluir-conta: excluir definitivamente uma conta (ex.: `fir…`, F8-T07)
//   - politica-senha: consultar a política de senha do projeto (Identity Platform, F8-T07)
//
// Segurança:
//   - Simula por padrão; só altera com `--aplicar` (no emulador/hml) ou `--confirmar <código>` + `--backup-antes` na produção.
//   - Nunca imprime e-mails completos nem tokens.
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';

import { configuracaoDoEmulador } from '../emu/portas.mjs';
import { abrirChamadas, mascararEmail } from '../ops/lib/credencial.mjs';
import { PROJETO_HML } from '../ops/lib/homologacao.mjs';
import { PROJETO_PRODUCAO } from '../ops/lib/leitura.mjs';
import { RAIZ_DO_REPOSITORIO } from '../ops/lib/pastas.mjs';
import { conferirBackupAntes } from '../ops/lib/travaDaProducao.mjs';

const HOSTS_LOCAIS = new Set(['127.0.0.1', 'localhost', '::1']);
const AMBIENTES = new Set(['emulator', 'hml', 'prod']);

/** @typedef {'listar' | 'conceder' | 'revogar' | 'excluir-conta' | 'politica-senha'} AcaoAdmin */

export function interpretarArgumentos(argv) {
  const args = new Map();
  const flags = new Set();
  const posicionais = [];
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const proximo = argv[i + 1];
      if (proximo !== undefined && !proximo.startsWith('--')) {
        args.set(a, proximo);
        i += 1;
      } else {
        flags.add(a);
      }
    } else {
      posicionais.push(a);
    }
  }
  const acao = posicionais[0] ?? 'listar';
  const env = args.get('--env') ?? 'emulator';
  if (!AMBIENTES.has(env)) throw new Error(`Ambiente inválido: "${env}". Use emulator, hml ou prod.`);
  return {
    acao,
    env,
    uid: args.get('--uid') ?? '',
    confirmar: args.get('--confirmar') ?? '',
    backupAntes: args.get('--backup-antes'),
    aplicar: flags.has('--aplicar') || Boolean(args.get('--confirmar')),
  };
}

/** Código determinístico de 8 hex para confirmar uma ação sensível em produção (§6). */
export function codigoDaAcao({ acao, env, projeto, uid, backupAntes = null }) {
  const resumo = JSON.stringify({ acao, env, projeto, uid, backupAntes });
  return crypto.createHash('sha256').update(resumo).digest('hex').slice(0, 8).toUpperCase();
}

export function montarClaimsAtualizadas(atuaisJson, conceder) {
  const atual = atuaisJson ? JSON.parse(atuaisJson) : {};
  const proximo = { ...atual };
  if (conceder) proximo.plataformaAdmin = true;
  else delete proximo.plataformaAdmin;
  return proximo;
}

export async function criarClienteAuth(env, opcoes = {}) {
  const procEnv = opcoes.procEnv ?? process.env;
  const fetchFn = opcoes.fetch ?? fetch;
  if (env === 'emulator') {
    const { projeto, emuladores } = configuracaoDoEmulador(procEnv);
    const { host, port } = emuladores.auth;
    if (!HOSTS_LOCAIS.has(host)) throw new Error(`Host do emulador inválido: ${host}`);
    const base = `http://${host}:${port}/identitytoolkit.googleapis.com/v1/projects/${projeto}`;
    const chamar = async (metodo, caminho, corpo) => {
      const r = await fetchFn(`${base}${caminho}`, {
        method: metodo,
        headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
        // oxlint-disable-next-line unicorn/no-invalid-fetch-options
        body: corpo ? JSON.stringify(corpo) : undefined,
      });
      const json = await r.json().catch(() => null);
      return { status: r.status, json };
    };
    return { projeto, descricao: `emulador ${projeto}`, chamar };
  }
  const projeto = env === 'hml' ? PROJETO_HML : PROJETO_PRODUCAO;
  const sessao = opcoes.chamadas ?? (await abrirChamadas(RAIZ_DO_REPOSITORIO, projeto));
  const base = `https://identitytoolkit.googleapis.com/v1/projects/${projeto}`;
  return {
    projeto,
    descricao: `${env === 'hml' ? 'homologação' : 'PRODUÇÃO'} ${projeto} (conta ${sessao.conta})`,
    chamar: (metodo, caminho, corpo) => sessao.chamar(metodo, `${base}${caminho}`, corpo, true),
  };
}

export async function executarAdminPlataforma(argv, opcoes = {}) {
  const params = interpretarArgumentos(argv);
  const cliente = opcoes.cliente ?? (await criarClienteAuth(params.env, opcoes));
  const sair = (msg) => {
    throw new Error(msg);
  };

  if (params.acao === 'politica-senha') {
    if (params.env === 'emulator') {
      return {
        ok: true,
        mensagem:
          'Emulador: sem política de senha gerenciada (Identity Platform). O app não cria contas (D-90): vale a do Firebase Auth.',
      };
    }
    const r = await cliente.chamar('GET', '/config');
    if (r.status !== 200) sair(`Falha ao ler configuração do Auth: HTTP ${r.status}`);
    const politica = r.json?.passwordPolicyConfig ?? null;
    return {
      ok: true,
      politica,
      mensagem: politica
        ? `Política de senha ativa no projeto ${cliente.projeto}.`
        : `Sem política de senha configurada no servidor (${cliente.projeto}; recurso depende do Identity Platform). O app não cria contas (D-90): vale o mínimo do Firebase Auth, de 6 caracteres.`,
    };
  }

  const consulta = await cliente.chamar('POST', '/accounts:query', { returnUserInfo: true });
  if (consulta.status !== 200) sair(`Falha ao consultar contas em ${cliente.descricao}: HTTP ${consulta.status}`);
  const contas = consulta.json?.userInfo ?? [];

  if (params.acao === 'listar') {
    const linhas = contas.map((u) => ({
      uid: `${u.localId.slice(0, 8)}…`,
      conta: mascararEmail(u.email),
      desabilitada: Boolean(u.disabled),
      plataformaAdmin: Boolean(u.customAttributes && JSON.parse(u.customAttributes).plataformaAdmin === true),
    }));
    return { ok: true, contas: linhas, mensagem: `${linhas.length} conta(s) em ${cliente.descricao}.` };
  }

  if (!params.uid) sair('Informe --uid <uid> para esta operação.');
  const alvo = contas.find((u) => u.localId === params.uid);
  if (!alvo) sair(`Conta não encontrada para o UID ${params.uid.slice(0, 8)}… em ${cliente.descricao}.`);

  const backupDesc =
    params.env === 'prod' && (params.aplicar || params.backupAntes)
      ? (opcoes.conferirBackup ?? conferirBackupAntes)(params.backupAntes, sair)
      : (params.backupAntes ?? null);
  const esperado = codigoDaAcao({
    acao: params.acao,
    env: params.env,
    projeto: cliente.projeto,
    uid: alvo.localId,
    backupAntes: backupDesc,
  });

  if (params.env === 'prod' && params.aplicar && params.confirmar.toUpperCase() !== esperado) {
    sair(
      `Produção exige --backup-antes <pasta> e --confirmar ${esperado} (protocolo AGENTS.md §6). Nenhuma alteração foi feita.`,
    );
  }

  if (params.acao === 'conceder' || params.acao === 'revogar') {
    const conceder = params.acao === 'conceder';
    const novasClaims = montarClaimsAtualizadas(alvo.customAttributes, conceder);
    if (!params.aplicar) {
      return {
        ok: true,
        simulado: true,
        codigo: esperado,
        mensagem: `[SIMULAÇÃO] ${conceder ? 'Conceder' : 'Revogar'} plataformaAdmin para ${mascararEmail(alvo.email)} (${alvo.localId.slice(0, 8)}…) em ${cliente.descricao}.`,
      };
    }
    const r = await cliente.chamar('POST', '/accounts:update', {
      localId: alvo.localId,
      customAttributes: JSON.stringify(novasClaims),
    });
    if (r.status !== 200) sair(`Falha ao gravar claims: HTTP ${r.status}`);
    return {
      ok: true,
      simulado: false,
      mensagem: `Claim plataformaAdmin ${conceder ? 'concedida' : 'revogada'} para ${mascararEmail(alvo.email)} (${alvo.localId.slice(0, 8)}…) em ${cliente.descricao}.`,
    };
  }

  if (params.acao === 'excluir-conta') {
    if (!params.aplicar) {
      return {
        ok: true,
        simulado: true,
        codigo: esperado,
        mensagem: `[SIMULAÇÃO] Excluir conta ${mascararEmail(alvo.email)} (${alvo.localId.slice(0, 8)}…, desabilitada=${Boolean(alvo.disabled)}) em ${cliente.descricao}.`,
      };
    }
    const r = await cliente.chamar('POST', '/accounts:delete', { localId: alvo.localId });
    if (r.status !== 200) sair(`Falha ao excluir conta: HTTP ${r.status}`);
    return {
      ok: true,
      simulado: false,
      mensagem: `Conta ${mascararEmail(alvo.email)} (${alvo.localId.slice(0, 8)}…) excluída em ${cliente.descricao}.`,
    };
  }

  sair(`Ação desconhecida: "${params.acao}". Use listar, conceder, revogar, excluir-conta ou politica-senha.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  executarAdminPlataforma(process.argv.slice(2))
    .then((res) => {
      console.log(res.mensagem);
      if (res.contas) console.table(res.contas);
      if (res.simulado && res.codigo) console.log(`Código de confirmação: ${res.codigo}`);
    })
    .catch((erro) => {
      console.error(erro instanceof Error ? erro.message : String(erro));
      process.exit(1);
    });
}
