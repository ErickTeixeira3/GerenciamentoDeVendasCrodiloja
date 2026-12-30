// Backup da produção, SOMENTE LEITURA (F0-T03, plano §3.4): completo, incremental ou de uma empresa só (F15-T02, D-78).
//
// Uso (na raiz do repositório):
//   npm run backup:prod -- [--rotulo nome]                                    completo
//   npm run backup:prod -- --incremental [--base <pasta>] [--rotulo nome]      só o que mudou desde o backup `--base`
//   npm run backup:prod -- --empresa <id> [--incremental [--base <pasta>]]     só uma empresa
//
// - Só o completo vale como backup antes de escrever na produção (`--backup-antes`, AGENTS.md §6).
// - O incremental grava a pasta inteira, como o completo, mas lê do Firestore só o que mudou e confere as contagens
//   (`lib/arvore.mjs`). Sem `--base`, parte do backup mais recente. Depois de uma escrita por script (migração ou
//   `ops:restaurar`), faça um completo.
// - O de uma empresa traz a empresa com todas as lojas, o plano dela e as contas dos membros, e nada das outras.
//
// Grava em `<CRODILOJA_BACKUPS ou ~/crodiloja-backups>/<AAAA-MM-DD>-<rotulo>/`, fora do repositório
// e do OneDrive, e nunca sobrescreve uma pasta existente. O `manifesto.json` traz o SHA-256 de
// cada arquivo. Na tela aparecem só contagens; e-mails saem mascarados e o token nunca aparece.
//
// Firestore: cada coleção da raiz vai para `firestore/collections/<Colecao>.json`, e as subcoleções,
// em qualquer nível, para `firestore/subcolecoes.json` (`{ "<Colecao>/<id>/<Sub>": [documentos] }`),
// gravado mesmo vazio para registrar que a consulta foi feita. No completo, a consulta custa 1 leitura por documento.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { criarLeituraDaArvore, lerArvoreDoBackup } from './lib/arvore.mjs';
import { abrirBackup, backupMaisRecente, tipoDoBackup } from './lib/backup-local.mjs';
import { abrirSessaoDeLeitura, mascararEmail, PROJETO_PRODUCAO } from './lib/leitura.mjs';
import { criarPastaNova, exigirPastaSegura, pastaDosBackups, RAIZ_DO_REPOSITORIO } from './lib/pastas.mjs';

/** Confere os parâmetros e abre o backup anterior, antes de qualquer acesso à rede. */
function lerOpcoes() {
  const { values: op } = parseArgs({
    options: {
      rotulo: { type: 'string' },
      incremental: { type: 'boolean', default: false },
      base: { type: 'string' },
      empresa: { type: 'string' },
    },
  });
  if (op.base && !op.incremental) throw new Error('--base só vale com --incremental.');
  if (op.empresa !== undefined && !/^[A-Za-z0-9_-]+$/.test(op.empresa)) throw new Error('--empresa: id inválido.');
  const hora = new Date().toISOString().slice(11, 16).replace(':', 'h');
  const padrao = [op.empresa && 'empresa', op.incremental && `incremental-${hora}`].filter(Boolean).join('-');
  const rotulo = op.rotulo ?? (padrao || 'completo');
  if (!/^[a-z0-9-]+$/.test(rotulo)) throw new Error('O rótulo aceita só letras minúsculas, números e hífen.');
  const empresa = op.empresa ?? null;
  return { rotulo, empresa, anterior: op.incremental ? abrirAnterior(op.base ?? backupMaisRecente(), empresa) : null };
}

/** O backup de onde o incremental parte: da produção, sem falhas e com tudo o que este vai trazer. */
function abrirAnterior(/** @type {string | null} */ pasta, /** @type {string | null} */ empresa) {
  if (!pasta)
    throw new Error('Nenhum backup anterior com todos os documentos: faça um completo antes (sem --incremental).');
  const anterior = abrirBackup(pasta);
  const { resumo } = anterior;
  if (resumo.projeto !== PROJETO_PRODUCAO)
    throw new Error(`O backup anterior é do projeto ${resumo.projeto}, não da produção.`);
  if (resumo.falhas?.length) throw new Error('O backup anterior teve leituras com falha: faça um completo.');
  if (!anterior.consultouSubcolecoes) throw new Error('O backup anterior não consultou subcoleções: faça um completo.');
  if (tipoDoBackup(resumo) === 'empresa' && resumo.empresa !== empresa)
    throw new Error(
      `O backup anterior é só da empresa ${resumo.empresa}: use --empresa ${resumo.empresa} ou outra base.`,
    );
  return anterior;
}

const { rotulo, empresa, anterior } = lerOpcoes();
const sessao = await abrirSessaoDeLeitura(RAIZ_DO_REPOSITORIO, PROJETO_PRODUCAO);
const dia = new Date().toISOString().slice(0, 10);
const destino = exigirPastaSegura(path.join(pastaDosBackups(), `${dia}-${rotulo}`));
if (fs.existsSync(destino)) throw new Error(`A pasta já existe e não será sobrescrita: ${destino}`);
const P = PROJETO_PRODUCAO;
const FS = `https://firestore.googleapis.com/v1/projects/${P}/databases/(default)`;

const manifesto = {};
const falhas = [];
function gravar(relativo, dados) {
  const conteudo = typeof dados === 'string' ? dados : JSON.stringify(dados, null, 2);
  const arquivo = path.join(destino, relativo);
  fs.mkdirSync(path.dirname(arquivo), { recursive: true });
  fs.writeFileSync(arquivo, conteudo);
  manifesto[relativo.replaceAll('\\', '/')] = {
    bytes: Buffer.byteLength(conteudo),
    sha256: crypto.createHash('sha256').update(conteudo).digest('hex'),
  };
}
async function lerOuFalhar(nome, metodo, url, corpo) {
  const r = await sessao.ler(metodo, url, corpo);
  if (r.status !== 200) falhas.push(`${nome}: HTTP ${r.status} ${r.json?.error?.message ?? ''}`.trim());
  return r;
}

const resumo = {
  projeto: P,
  conta: sessao.conta,
  tipo: anterior ? 'incremental' : 'completo',
  empresa,
  ...(anterior
    ? { base: { pasta: path.basename(anterior.pasta), manifesto: anterior.sha256, inicio: anterior.resumo.inicio } }
    : {}),
  inicio: new Date().toISOString(),
};

// 1. Firestore, antes do resto: os documentos, só com o que mudou no incremental e só da empresa com `--empresa`.
const leitura = criarLeituraDaArvore({ ler: sessao.ler, raiz: FS, falhas });
const arvore = await lerArvoreDoBackup(leitura, {
  empresa,
  anterior: anterior ? { arvore: anterior, inicio: anterior.resumo.inicio } : null,
});
criarPastaNova(destino);

// 2. Hosting: releases do canal live e arquivos da versão publicada.
const releases = await lerOuFalhar(
  'hosting',
  'GET',
  `https://firebasehosting.googleapis.com/v1beta1/sites/${P}/channels/live/releases?pageSize=10`,
);
gravar('hosting/releases.json', releases.json);
const versaoPublicada = releases.json?.releases?.[0]?.version?.name ?? null;
resumo.hosting = {
  versaoPublicada,
  releases: (releases.json?.releases ?? []).map((r) => ({
    em: r.releaseTime,
    tipo: r.type,
    por: mascararEmail(r.releaseUser?.email),
    versao: r.version?.name,
  })),
};
if (versaoPublicada) {
  const arquivos = await lerOuFalhar(
    'hosting/arquivos',
    'GET',
    `https://firebasehosting.googleapis.com/v1beta1/${versaoPublicada}/files?pageSize=200`,
  );
  gravar('hosting/live-files.json', arquivos.json);
}

// 3. Regras publicadas.
const regras = await lerOuFalhar('regras', 'GET', `https://firebaserules.googleapis.com/v1/projects/${P}/releases`);
gravar('rules/releases.json', regras.json);
resumo.regras = [];
for (const release of regras.json?.releases ?? []) {
  const ruleset = await lerOuFalhar(
    'regras/ruleset',
    'GET',
    `https://firebaserules.googleapis.com/v1/${release.rulesetName}`,
  );
  const nome = release.name.split('/').pop();
  for (const arquivo of ruleset.json?.source?.files ?? []) gravar(`rules/${nome}__${arquivo.name}`, arquivo.content);
  resumo.regras.push({ release: nome, atualizadaEm: release.updateTime });
}

// 4. Banco, índices, Auth e Storage. No backup de uma empresa, só as contas dos membros dela.
const banco = await lerOuFalhar('banco', 'GET', FS);
gravar('firestore/database.json', banco.json);
resumo.banco = { local: banco.json?.locationId, protecaoContraExclusao: banco.json?.deleteProtectionState };
const indices = await lerOuFalhar('índices', 'GET', `${FS}/collectionGroups/-/indexes`);
gravar('firestore/indexes.json', indices.json);
resumo.indices = (indices.json?.indexes ?? []).length;
const configAuth = await lerOuFalhar(
  'auth/config',
  'GET',
  `https://identitytoolkit.googleapis.com/admin/v2/projects/${P}/config`,
);
gravar('auth/config.json', configAuth.json);
resumo.auth = { cadastroDesligado: configAuth.json?.client?.permissions?.disabledUserSignup ?? false };
const contas = await lerOuFalhar(
  'auth/contas',
  'POST',
  `https://identitytoolkit.googleapis.com/v1/projects/${P}/accounts:query`,
  { returnUserInfo: true, limit: '500' },
);
const uidsDaEmpresa = new Set(
  (arvore.colecoes.get(`Empresas/${empresa}/Membros`) ?? []).map((m) => m.name.split('/').pop()),
);
const contasDoBackup = (contas.json?.userInfo ?? []).filter((u) => !empresa || uidsDaEmpresa.has(u.localId));
const listaDeContas = contasDoBackup.map((u) => ({
  uid: u.localId,
  email: u.email,
  disabled: Boolean(u.disabled),
  createdAt: u.createdAt ? new Date(Number(u.createdAt)).toISOString() : null,
  lastLoginAt: u.lastLoginAt ? new Date(Number(u.lastLoginAt)).toISOString() : null,
  customClaims: u.customAttributes ?? null,
  providers: (u.providerUserInfo ?? []).map((p) => p.providerId),
}));
gravar('auth/users.json', listaDeContas);
resumo.auth.contas = listaDeContas.length;
resumo.auth.desabilitadas = listaDeContas.filter((u) => u.disabled).length;
const buckets = await sessao.ler('GET', `https://firebasestorage.googleapis.com/v1beta/projects/${P}/buckets`);
gravar('storage/buckets.json', buckets.json);
resumo.storage = (buckets.json?.buckets ?? []).length;

// 5. Os arquivos do Firestore: as coleções da raiz, cada uma no seu, e as subcoleções num só.
resumo.colecoes = {};
/** @type {Record<string, unknown[]>} */
const subcolecoes = {};
for (const caminho of [...arvore.colecoes.keys()].sort()) {
  const documentos = arvore.colecoes.get(caminho) ?? [];
  if (caminho.includes('/')) subcolecoes[caminho] = documentos;
  else {
    gravar(`firestore/collections/${caminho}.json`, documentos);
    resumo.colecoes[caminho] = documentos.length;
  }
}
gravar('firestore/subcolecoes.json', subcolecoes);
resumo.subcolecoes = Object.fromEntries(Object.entries(subcolecoes).map(([c, docs]) => [c, docs.length]));
resumo.documentosConsultadosPorSubcolecoes = arvore.consultados;
resumo.ausentesComSubcolecoes = arvore.ausentes;
resumo.leiturasEstimadas = leitura.leituras();
if (anterior) resumo.colecoesRelidas = arvore.relidas;

resumo.fim = new Date().toISOString();
resumo.falhas = falhas;
gravar('summary.json', resumo);
const textoDoManifesto = JSON.stringify(manifesto, null, 2);
fs.writeFileSync(path.join(destino, 'manifesto.json'), textoDoManifesto);

const totalDeBytes = Object.values(manifesto).reduce((soma, a) => soma + a.bytes, 0);
const descricao = [
  anterior ? `incremental, a partir de ${path.basename(anterior.pasta)}` : 'completo',
  empresa ? `só da empresa ${empresa}` : '',
].filter(Boolean);
console.log(`Backup ${descricao.join(', ')}, em: ${destino}`);
console.log(
  `Conta: ${sessao.conta} | hosting: ${versaoPublicada?.split('/').pop() ?? '-'} | índices: ${resumo.indices} | contas: ${resumo.auth.contas} (${resumo.auth.desabilitadas} desabilitadas)`,
);
console.log(
  `Coleções: ${Object.entries(resumo.colecoes)
    .map(([c, n]) => `${c} ${n}`)
    .join(', ')}`,
);
const totalSub = Object.values(resumo.subcolecoes).reduce((soma, n) => soma + n, 0);
console.log(
  `Subcoleções: ${Object.keys(resumo.subcolecoes).length} (${totalSub} documentos), em ${arvore.consultados} documentos consultados; ausentes com subcoleções: ${arvore.ausentes}`,
);
console.log(
  `Leituras do Firestore (estimativa): ${leitura.leituras()}${anterior ? `; coleções relidas inteiras: ${arvore.relidas.join(', ') || 'nenhuma'}` : ''}`,
);
console.log(
  `${Object.keys(manifesto).length} arquivos, ${totalDeBytes} bytes; SHA-256 do manifesto: ${crypto.createHash('sha256').update(textoDoManifesto).digest('hex')}`,
);
if (falhas.length) {
  console.error(`ATENÇÃO, ${falhas.length} leitura(s) falharam:\n- ${falhas.join('\n- ')}`);
  process.exit(1);
}
