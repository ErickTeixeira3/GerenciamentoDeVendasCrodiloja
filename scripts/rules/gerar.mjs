// Gera as regras v2 do Firestore (F6-T06.b, F6-T02.f): `npm run rules:gerar` grava `firestore.rules`;
// `npm run rules:gerar -- --conferir` só confere que o arquivo está em dia (sai com erro se não estiver).
// Carrega o TypeScript do gerador pelo Vite (`runnerImport`), com os atalhos do tsconfig.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const conferir = process.argv.includes('--conferir');

const { module: gerador } = await runnerImport(path.join(RAIZ, 'scripts/rules/regrasV2.ts'), {
  configFile: false,
  root: RAIZ,
  logLevel: 'error',
  resolve: { tsconfigPaths: true },
});
const { texto, problemas } = gerador.montarRegrasV2(RAIZ);
if (problemas.length) {
  console.error(`Regras v2 com problema:\n- ${problemas.join('\n- ')}`);
  process.exit(1);
}
const arquivo = path.join(RAIZ, gerador.ARQUIVO_DAS_REGRAS_V2);
const atual = fs.existsSync(arquivo) ? fs.readFileSync(arquivo, 'utf8').replace(/\r\n/g, '\n') : null;
if (conferir) {
  if (atual !== texto) {
    console.error(`${gerador.ARQUIVO_DAS_REGRAS_V2} está desatualizado: rode "npm run rules:gerar".`);
    process.exit(1);
  }
  console.log(`${gerador.ARQUIVO_DAS_REGRAS_V2} em dia.`);
} else {
  fs.writeFileSync(arquivo, texto);
  console.log(`${gerador.ARQUIVO_DAS_REGRAS_V2} gerado (${texto.split('\n').length} linhas).`);
}
