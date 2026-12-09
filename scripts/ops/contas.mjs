// Atividade das contas do Firebase Auth da produção, SOMENTE LEITURA (F0-T03).
//
// Uso (na raiz do repositório): npm run ops:contas
//
// Mostra e-mail mascarado, início do uid, criação, último login, último token emitido,
// troca de senha e situação. Não mostra hashes, tokens nem e-mails completos.
import { abrirSessaoDeLeitura, mascararEmail, PROJETO_PRODUCAO } from './lib/leitura.mjs';
import { RAIZ_DO_REPOSITORIO } from './lib/pastas.mjs';

const sessao = await abrirSessaoDeLeitura(RAIZ_DO_REPOSITORIO, PROJETO_PRODUCAO);
const r = await sessao.ler(
  'POST',
  `https://identitytoolkit.googleapis.com/v1/projects/${PROJETO_PRODUCAO}/accounts:query`,
  { returnUserInfo: true, limit: '500' },
);
if (r.status !== 200) {
  console.error(`Falha ao ler as contas: HTTP ${r.status} ${r.json?.error?.message ?? ''}`);
  process.exit(1);
}

const data = (ms) => (ms ? new Date(Number(ms)).toISOString().slice(0, 16).replace('T', ' ') : '-');
const linhas = (r.json?.userInfo ?? []).map((u) => ({
  conta: mascararEmail(u.email),
  uid: `${u.localId.slice(0, 6)}…`,
  criada: data(u.createdAt),
  ultimoLogin: data(u.lastLoginAt),
  ultimoToken: u.lastRefreshAt ? u.lastRefreshAt.slice(0, 16).replace('T', ' ') : '-',
  senhaTrocada: data(u.passwordUpdatedAt),
  verificada: Boolean(u.emailVerified),
  desabilitada: Boolean(u.disabled),
  claims: u.customAttributes ? Object.keys(JSON.parse(u.customAttributes)).join(',') : '-',
}));
console.log(`Projeto ${PROJETO_PRODUCAO}, consultado por ${sessao.conta}: ${linhas.length} conta(s).`);
console.table(linhas);
