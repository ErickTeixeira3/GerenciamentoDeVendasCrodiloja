// Compara dois backups locais (F0-T03). Só lê arquivos locais; não acessa a rede.
//
// Uso: npm run ops:comparar -- <pasta-antiga> <pasta-nova>
//
// Mostra, por coleção, os documentos novos, removidos e alterados (pelo updateTime), e as
// mudanças em regras, índices, Auth, banco e hosting. Mostra ids e contagens, nunca o conteúdo
// dos documentos nem e-mails.
import fs from 'node:fs';
import path from 'node:path';

const [antiga, nova] = process.argv.slice(2);
if (!antiga || !nova) {
  console.error('Uso: npm run ops:comparar -- <pasta-antiga> <pasta-nova>');
  process.exit(1);
}
const lerJson = (pasta, relativo) => {
  const arquivo = path.join(pasta, relativo);
  return fs.existsSync(arquivo) ? JSON.parse(fs.readFileSync(arquivo, 'utf8')) : null;
};
const lerTexto = (pasta, relativo) => {
  const arquivo = path.join(pasta, relativo);
  return fs.existsSync(arquivo) ? fs.readFileSync(arquivo, 'utf8') : null;
};
const listar = (pasta, relativo) => {
  const dir = path.join(pasta, relativo);
  return fs.existsSync(dir) ? fs.readdirSync(dir) : [];
};

console.log(`Comparando ${path.basename(antiga)} → ${path.basename(nova)}\n`);

// Firestore
function compararColecao(nome, docsAntigos, docsNovos) {
  const porId = (docs) => new Map((docs ?? []).map((d) => [d.name.split('/').pop(), d.updateTime]));
  const a = porId(docsAntigos);
  const b = porId(docsNovos);
  const novos = [...b.keys()].filter((id) => !a.has(id));
  const removidos = [...a.keys()].filter((id) => !b.has(id));
  const alterados = [...b.keys()].filter((id) => a.has(id) && a.get(id) !== b.get(id));
  const detalhe = (rotulo, ids) =>
    ids.length ? ` | ${rotulo} ${ids.length}: ${ids.slice(0, 10).join(', ')}${ids.length > 10 ? '…' : ''}` : '';
  console.log(
    `${nome}: ${a.size} → ${b.size}${detalhe('novos', novos)}${detalhe('removidos', removidos)}${detalhe('alterados', alterados)}`,
  );
}
const colecoes = new Set([...listar(antiga, 'firestore/collections'), ...listar(nova, 'firestore/collections')]);
for (const arquivo of [...colecoes].sort()) {
  compararColecao(
    arquivo.replace(/\.json$/, ''),
    lerJson(antiga, `firestore/collections/${arquivo}`),
    lerJson(nova, `firestore/collections/${arquivo}`),
  );
}
// Subcoleções: só existem nos backups a partir do R-0017.
const subAntigas = lerJson(antiga, 'firestore/subcolecoes.json');
const subNovas = lerJson(nova, 'firestore/subcolecoes.json');
const situacao = (sub) => (sub ? `${Object.keys(sub).length} subcoleções` : 'não consultadas');
console.log(`Subcoleções: ${situacao(subAntigas)} → ${situacao(subNovas)}`);
for (const caminho of [...new Set([...Object.keys(subAntigas ?? {}), ...Object.keys(subNovas ?? {})])].sort()) {
  compararColecao(caminho, subAntigas?.[caminho], subNovas?.[caminho]);
}

// Regras, índices, banco, Auth e hosting
const regras = (pasta) =>
  listar(pasta, 'rules')
    .filter((f) => f.includes('__'))
    .map((f) => lerTexto(pasta, `rules/${f}`))
    .join('\n');
console.log(`\nRegras: ${regras(antiga) === regras(nova) ? 'iguais' : 'DIFERENTES'}`);
const indices = (pasta) => (lerJson(pasta, 'firestore/indexes.json')?.indexes ?? []).length;
console.log(`Índices: ${indices(antiga)} → ${indices(nova)}`);
const protecao = (pasta) => lerJson(pasta, 'firestore/database.json')?.deleteProtectionState ?? '-';
console.log(`Proteção contra exclusão: ${protecao(antiga)} → ${protecao(nova)}`);
const cadastro = (pasta) => lerJson(pasta, 'auth/config.json')?.client?.permissions?.disabledUserSignup ?? false;
console.log(`Cadastro público desligado: ${cadastro(antiga)} → ${cadastro(nova)}`);
const contas = (pasta) => lerJson(pasta, 'auth/users.json') ?? [];
const resumoContas = (lista) => `${lista.length} contas, ${lista.filter((u) => u.disabled).length} desabilitadas`;
console.log(`Contas: ${resumoContas(contas(antiga))} → ${resumoContas(contas(nova))}`);
const loginsNovos = contas(nova).filter((u) => {
  const anterior = contas(antiga).find((x) => x.uid === u.uid);
  return anterior && anterior.lastLoginAt !== u.lastLoginAt;
}).length;
console.log(`Contas com login novo desde o backup antigo: ${loginsNovos}`);
const versao = (pasta) =>
  lerJson(pasta, 'hosting/releases.json')?.releases?.[0]?.version?.name?.split('/').pop() ?? '-';
console.log(`Hosting publicado: ${versao(antiga)} → ${versao(nova)}`);
