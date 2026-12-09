// Inicia os emuladores do Auth e do Firestore, com a interface (F0-T05).
//
// Uso: npm run emu          (parar: Ctrl+C no terminal ou `npm run emu:parar`)
// Vários agentes ao mesmo tempo: CRODILOJA_EMU_INSTANCIA=1 CRODILOJA_EMU_PROJETO=demo-t05 npm run emu
// O app (npm run dev) lê as mesmas variáveis e se conecta às mesmas portas.
//
// Cada instância roda numa pasta própria, fora do repositório, com a configuração gerada e os
// logs do emulador. O PID fica em `pid` nessa pasta, para o `emu:parar` encerrar só esta instância.
//
// Dados (F0-T06): CRODILOJA_EMU_IMPORTAR=<pasta> sobe o emulador com os dados de um `npm run emu:exportar`.
// A semente entra com `npm run emu:seed`, com o emulador no ar.
import fs from 'node:fs';
import { exigirPastaSegura } from '../ops/lib/pastas.mjs';
import { iniciarEmuladores, instanciaDe, pidDaInstancia } from './portas.mjs';

const instancia = instanciaDe();
const { projeto, deslocamento, emuladores, pasta } = instancia;
const emExecucao = pidDaInstancia(pasta);
if (emExecucao) {
  throw new Error(
    `Já existe um emulador ${projeto} com deslocamento ${deslocamento} (PID ${emExecucao}). Pare com "npm run emu:parar".`,
  );
}

console.log(
  `Emulador: projeto ${projeto}, Firestore ${emuladores.firestore.port}, Auth ${emuladores.auth.port}, interface ${emuladores.ui.port}.`,
);
console.log(`Configuração e logs em ${pasta}`);
const importar = process.env.CRODILOJA_EMU_IMPORTAR;
if (importar && !fs.existsSync(exigirPastaSegura(importar)))
  throw new Error(`Pasta para importar não existe: ${importar}`);
if (importar) console.log(`Importando os dados de ${importar}`);
const processo = iniciarEmuladores(
  instancia,
  'auth,firestore',
  { stdio: 'inherit' },
  importar ? ['--import', exigirPastaSegura(importar)] : [],
);
processo.on('exit', (codigo) => process.exit(codigo ?? 0));
for (const sinal of ['SIGINT', 'SIGTERM']) process.on(sinal, () => processo.kill(sinal));
