// Carrega a semente no emulador da instância (F0-T06): `npm run emu:seed [-- --semente <pasta>]`.
//
// O emulador precisa estar no ar (`npm run emu`, com as mesmas variáveis CRODILOJA_EMU_*). A carga apaga
// tudo o que havia nele, cria as contas com os mesmos UIDs e a senha do emulador e grava os documentos.
// Depois, confere a contagem de cada coleção com o manifesto da semente.
import { parseArgs } from 'node:util';
import { abrirSemente, sementePadrao } from './lib/arquivos.mjs';
import { carregarNoEmulador } from './lib/carga.mjs';

try {
  const { values: op } = parseArgs({ options: { semente: { type: 'string' } } });
  const pasta = op.semente ?? sementePadrao();
  const semente = abrirSemente(pasta);
  const emulador = await carregarNoEmulador(semente).catch((erro) => {
    if (erro instanceof TypeError)
      throw new Error('O emulador não responde. Rode "npm run emu" com as mesmas variáveis.');
    throw erro;
  });
  const divergentes = [];
  for (const [colecao, esperado] of Object.entries(semente.manifesto.contagens)) {
    const n = await emulador.contar(colecao);
    console.log(`  ${colecao}: ${n}`);
    if (n !== esperado) divergentes.push(`${colecao} (${n} de ${esperado})`);
  }
  if (divergentes.length) throw new Error(`Contagens diferentes da semente: ${divergentes.join(', ')}.`);
  console.log(
    `Semente ${pasta} carregada no ${emulador.projeto}: ${semente.documentos.length} documentos e ${semente.contas.length} contas.`,
  );
} catch (erro) {
  console.error(`Erro: ${erro instanceof Error ? erro.message : erro}`);
  process.exit(1);
}
