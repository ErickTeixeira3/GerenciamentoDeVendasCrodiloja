// Gera a semente anonimizada a partir de um backup local da produção (F0-T06). Não acessa a rede.
//
// Uso: npm run seed:gerar -- --backup <pasta> --tipo teste|ensaio [--nome <nome>]
// - teste: a semente congelada dos testes E2E e do dia a dia (nome padrão `teste`). Nunca é sobrescrita:
//   para trocar, gere outra com --nome e aponte CRODILOJA_SEMENTE para ela.
// - ensaio: gerada de um backup novo antes de cada ensaio de migração (nome padrão `ensaio-<backup>`).
// - Junto vai uma empresa fictícia com duas lojas e um titular próprio (F15-T02.c, `lib/empresaFicticia.ts`).
// Na tela aparecem só contagens.
import path from 'node:path';
import { parseArgs } from 'node:util';
import { abrirBackup } from '../ops/lib/backup-local.mjs';
import { gravarSemente, pastaDosDados } from './lib/arquivos.mjs';
import { comEmpresaFicticia, EMPRESA_FICTICIA } from './lib/empresaFicticia';
import { montarSemente } from './lib/semente.mjs';

export async function principal(argumentos: string[]): Promise<number> {
  const { values: op } = parseArgs({
    args: argumentos,
    options: { backup: { type: 'string' }, tipo: { type: 'string' }, nome: { type: 'string' } },
  });
  if (!op.backup) throw new Error('Informe --backup <pasta>.');
  if (op.tipo !== 'teste' && op.tipo !== 'ensaio') throw new Error('Informe --tipo teste ou --tipo ensaio.');
  const backup = abrirBackup(op.backup);
  if (backup.resumo.falhas?.length) throw new Error('O backup teve leituras com falha e pode estar incompleto.');
  const nomeDoBackup = path.basename(backup.pasta);
  const nome = op.nome ?? (op.tipo === 'teste' ? 'teste' : `ensaio-${nomeDoBackup}`);
  if (!/^[\w.-]+$/.test(nome)) throw new Error('O --nome só aceita letras, números, ponto, hífen e sublinhado.');

  const colecoes = Object.fromEntries(backup.colecoes.map((c: string) => [c, backup.documentos(c)]));
  const geradaEm = new Date();
  const semente = await comEmpresaFicticia(
    montarSemente({ contas: backup.lerJson('auth/users.json'), colecoes }),
    geradaEm,
  );
  const pasta = path.join(pastaDosDados(), 'seed', nome);
  const manifesto = gravarSemente(pasta, semente, {
    tipo: op.tipo,
    geradaEm: geradaEm.toISOString(),
    empresaFicticia: EMPRESA_FICTICIA.empresaId,
    origem: { backup: nomeDoBackup, sha256: backup.sha256, projeto: backup.resumo.projeto, fim: backup.resumo.fim },
  });
  console.log(`Semente ${op.tipo} gravada em ${pasta}`);
  console.log(
    `${manifesto.documentos} documentos e ${manifesto.contas} contas (e-mails trocados por usuarioN@teste.local), ` +
      `com a empresa fictícia ${EMPRESA_FICTICIA.empresaId} (${1 + EMPRESA_FICTICIA.outrasLojas.length} lojas).`,
  );
  for (const [colecao, n] of Object.entries(manifesto.contagens)) console.log(`  ${colecao}: ${n}`);
  return 0;
}
