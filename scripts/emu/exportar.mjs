// Exporta os dados do emulador em execução, sem encerrá-lo (F0-T06; pendência do R-0017).
//
// Uso: npm run emu:exportar [-- --nome <nome>]   (mesmas variáveis CRODILOJA_EMU_* do `npm run emu`)
// Grava em `<CRODILOJA_DADOS>/emulador/<projeto>-<nome>`, fora do repositório e do OneDrive, numa pasta nova.
// Para voltar a esses dados: CRODILOJA_EMU_IMPORTAR=<pasta> npm run emu.
// O `emu:parar` encerra à força no Windows, então a exportação na saída não serve: por isso este comando.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { pastaDosDados } from '../seed/lib/arquivos.mjs';
import { FIREBASE_TOOLS, instanciaDe, pidDaInstancia } from './portas.mjs';

try {
  const { values: op } = parseArgs({ options: { nome: { type: 'string' } } });
  const nome = op.nome ?? new Date().toISOString().slice(0, 19).replaceAll(':', '-');
  if (!/^[\w.-]+$/.test(nome)) throw new Error('O --nome só aceita letras, números, ponto, hífen e sublinhado.');
  const instancia = instanciaDe();
  if (!pidDaInstancia(instancia.pasta))
    throw new Error(`Nenhum emulador ${instancia.projeto} com deslocamento ${instancia.deslocamento} em execução.`);
  const destino = path.join(pastaDosDados(), 'emulador', `${instancia.projeto}-${nome}`);
  if (fs.existsSync(destino)) throw new Error(`A pasta já existe e não será sobrescrita: ${destino}`);
  const resultado = spawnSync(
    process.execPath,
    [
      FIREBASE_TOOLS,
      'emulators:export',
      destino,
      '--project',
      instancia.projeto,
      '--config',
      path.join(instancia.pasta, 'firebase.json'),
    ],
    { cwd: instancia.pasta, stdio: 'inherit' },
  );
  if (resultado.status !== 0) throw new Error('O firebase-tools não conseguiu exportar.');
  console.log(`Dados exportados em ${destino}`);
} catch (erro) {
  console.error(`Erro: ${erro instanceof Error ? erro.message : erro}`);
  process.exit(1);
}
