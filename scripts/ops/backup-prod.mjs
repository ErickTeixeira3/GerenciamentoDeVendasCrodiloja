// Backup completo da produção, SOMENTE LEITURA (F0-T03, plano §3.4).
//
// Uso (na raiz do repositório): npm run backup:prod -- [--rotulo nome]
//
// Grava em `<CRODILOJA_BACKUPS ou ~/crodiloja-backups>/<AAAA-MM-DD>-<rotulo>/`, fora do repositório
// e do OneDrive, e nunca sobrescreve uma pasta existente. O `manifesto.json` traz o SHA-256 de
// cada arquivo. Na tela aparecem só contagens; e-mails saem mascarados e o token nunca aparece.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { abrirSessaoDeLeitura, mascararEmail, PROJETO_PRODUCAO } from './lib/leitura.mjs';
import { criarPastaNova, exigirPastaSegura, pastaDosBackups, RAIZ_DO_REPOSITORIO } from './lib/pastas.mjs';

const { values: opcoes } = parseArgs({ options: { rotulo: { type: 'string', default: 'completo' } } });
if (!/^[a-z0-9-]+$/.test(opcoes.rotulo)) throw new Error('O rótulo aceita só letras minúsculas, números e hífen.');

const dia = new Date().toISOString().slice(0, 10);
const destino = criarPastaNova(exigirPastaSegura(path.join(pastaDosBackups(), `${dia}-${opcoes.rotulo}`)));
const sessao = await abrirSessaoDeLeitura(RAIZ_DO_REPOSITORIO, PROJETO_PRODUCAO);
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

const resumo = { projeto: P, conta: sessao.conta, inicio: new Date().toISOString() };

// 1. Hosting: releases do canal live e arquivos da versão publicada.
const releases = await lerOuFalhar('hosting', 'GET', `https://firebasehosting.googleapis.com/v1beta1/sites/${P}/channels/live/releases?pageSize=10`);
gravar('hosting/releases.json', releases.json);
const versaoPublicada = releases.json?.releases?.[0]?.version?.name ?? null;
resumo.hosting = {
  versaoPublicada,
  releases: (releases.json?.releases ?? []).map((r) => ({ em: r.releaseTime, tipo: r.type, por: mascararEmail(r.releaseUser?.email), versao: r.version?.name })),
};
if (versaoPublicada) {
  const arquivos = await lerOuFalhar('hosting/arquivos', 'GET', `https://firebasehosting.googleapis.com/v1beta1/${versaoPublicada}/files?pageSize=200`);
  gravar('hosting/live-files.json', arquivos.json);
}

// 2. Regras publicadas.
const regras = await lerOuFalhar('regras', 'GET', `https://firebaserules.googleapis.com/v1/projects/${P}/releases`);
gravar('rules/releases.json', regras.json);
resumo.regras = [];
for (const release of regras.json?.releases ?? []) {
  const ruleset = await lerOuFalhar('regras/ruleset', 'GET', `https://firebaserules.googleapis.com/v1/${release.rulesetName}`);
  const nome = release.name.split('/').pop();
  for (const arquivo of ruleset.json?.source?.files ?? []) gravar(`rules/${nome}__${arquivo.name}`, arquivo.content);
  resumo.regras.push({ release: nome, atualizadaEm: release.updateTime });
}

// 3. Banco, índices, Auth e Storage.
const banco = await lerOuFalhar('banco', 'GET', FS);
gravar('firestore/database.json', banco.json);
resumo.banco = { local: banco.json?.locationId, protecaoContraExclusao: banco.json?.deleteProtectionState };
const indices = await lerOuFalhar('índices', 'GET', `${FS}/collectionGroups/-/indexes`);
gravar('firestore/indexes.json', indices.json);
resumo.indices = (indices.json?.indexes ?? []).length;
const configAuth = await lerOuFalhar('auth/config', 'GET', `https://identitytoolkit.googleapis.com/admin/v2/projects/${P}/config`);
gravar('auth/config.json', configAuth.json);
resumo.auth = { cadastroDesligado: configAuth.json?.client?.permissions?.disabledUserSignup ?? false };
const contas = await lerOuFalhar('auth/contas', 'POST', `https://identitytoolkit.googleapis.com/v1/projects/${P}/accounts:query`, { returnUserInfo: true, limit: '500' });
const listaDeContas = (contas.json?.userInfo ?? []).map((u) => ({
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

// 4. Firestore: todas as coleções da raiz, documento por documento.
const colecoes = await lerOuFalhar('coleções', 'POST', `${FS}/documents:listCollectionIds`, { pageSize: 200 });
resumo.colecoes = {};
for (const colecao of colecoes.json?.collectionIds ?? []) {
  const documentos = [];
  let pagina = '';
  do {
    const r = await lerOuFalhar(`coleção ${colecao}`, 'GET', `${FS}/documents/${encodeURIComponent(colecao)}?pageSize=300${pagina ? `&pageToken=${encodeURIComponent(pagina)}` : ''}`);
    if (r.status !== 200) break;
    documentos.push(...(r.json?.documents ?? []));
    pagina = r.json?.nextPageToken ?? '';
  } while (pagina);
  gravar(`firestore/collections/${colecao}.json`, documentos);
  resumo.colecoes[colecao] = documentos.length;
}

resumo.fim = new Date().toISOString();
resumo.falhas = falhas;
gravar('summary.json', resumo);
const textoDoManifesto = JSON.stringify(manifesto, null, 2);
fs.writeFileSync(path.join(destino, 'manifesto.json'), textoDoManifesto);

const totalDeBytes = Object.values(manifesto).reduce((soma, a) => soma + a.bytes, 0);
console.log(`Backup em: ${destino}`);
console.log(`Conta: ${sessao.conta} | hosting: ${versaoPublicada?.split('/').pop() ?? '-'} | índices: ${resumo.indices} | contas: ${resumo.auth.contas} (${resumo.auth.desabilitadas} desabilitadas)`);
console.log(`Coleções: ${Object.entries(resumo.colecoes).map(([c, n]) => `${c} ${n}`).join(', ')}`);
console.log(`${Object.keys(manifesto).length} arquivos, ${totalDeBytes} bytes; SHA-256 do manifesto: ${crypto.createHash('sha256').update(textoDoManifesto).digest('hex')}`);
if (falhas.length) {
  console.error(`ATENÇÃO, ${falhas.length} leitura(s) falharam:\n- ${falhas.join('\n- ')}`);
  process.exit(1);
}
