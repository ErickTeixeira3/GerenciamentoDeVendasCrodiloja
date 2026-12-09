// Pastas temporárias dos testes, fora do repositório e do OneDrive.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PREFIXO = 'crodiloja-teste-';

/** Cria uma pasta temporária nova. Quem cria apaga com `apagarPastaTemporaria`. */
export function pastaTemporaria(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), PREFIXO));
}

/** Apaga uma pasta criada por `pastaTemporaria`, e só ela. */
export function apagarPastaTemporaria(pasta: string): void {
  if (!path.basename(pasta).startsWith(PREFIXO) || path.dirname(pasta) !== os.tmpdir()) {
    throw new Error(`Pasta fora das temporárias dos testes: ${pasta}`);
  }
  fs.rmSync(pasta, { recursive: true, force: true });
}

/** Grava os arquivos { caminho relativo: conteúdo } dentro de `pasta`, criando as subpastas. */
export function gravarArquivos(pasta: string, arquivos: Record<string, string>): void {
  for (const [relativo, conteudo] of Object.entries(arquivos)) {
    const destino = path.join(pasta, relativo);
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    fs.writeFileSync(destino, conteudo);
  }
}
