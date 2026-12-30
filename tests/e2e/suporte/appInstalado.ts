// O app instalado no E2E (F15-T05.d; AF-64, AF-65): builds com o service worker ligado (os outros testes o deixam
// desligado, porque ele guardaria os arquivos de um teste para o outro) e um servidor que, como o Hosting, publica uma
// versão nova no mesmo endereço e pode sair do ar.
import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import path from 'node:path';
import { promisify } from 'node:util';

const instancia = Number(process.env.CRODILOJA_EMU_INSTANCIA ?? 0);
export const PORTA_DO_APP_INSTALADO = 5190 + instancia;
export const ENDERECO_DO_APP_INSTALADO = `http://127.0.0.1:${PORTA_DO_APP_INSTALADO}`;

/** Faz o build do app na versão dada, com o service worker, e devolve a pasta. */
export async function construirVersao(versao: string): Promise<string> {
  const pasta = path.resolve(`node_modules/.e2e/instalado-${instancia}-${versao.replace(/\W/g, '_')}`);
  await promisify(execFile)(
    process.execPath,
    [
      path.resolve('node_modules/vite/bin/vite.js'),
      'build',
      '--mode=emulator',
      `--outDir=${pasta}`,
      '--emptyOutDir',
      '--logLevel=warn',
    ],
    { env: { ...process.env, VITE_APP_VERSION: versao, VITE_PWA_NO_EMULADOR: 'true' } },
  );
  return pasta;
}

const TIPOS: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
};

export class ServidorDoApp {
  #servidor: Server | null = null;
  #pasta = '';

  /** Publica a versão desta pasta: a partir daqui, só os arquivos dela existem. */
  publicar(pasta: string) {
    this.#pasta = pasta;
  }

  async ligar() {
    const servidor = createServer((pedido, resposta) => {
      const caminho = decodeURIComponent(new URL(pedido.url ?? '/', ENDERECO_DO_APP_INSTALADO).pathname);
      const extensao = path.extname(caminho);
      // Como no Hosting: um caminho do app (sem extensão) leva ao `index.html`; um arquivo que não existe dá 404.
      const arquivo = path.join(this.#pasta, extensao ? path.normalize(caminho) : 'index.html');
      readFile(arquivo).then(
        (conteudo) => {
          resposta.writeHead(200, {
            'Content-Type': TIPOS[extensao || '.html'] ?? 'application/octet-stream',
            'Cache-Control': 'no-cache',
          });
          resposta.end(conteudo);
        },
        () => {
          resposta.writeHead(404);
          resposta.end();
        },
      );
    });
    await new Promise<void>((pronto, falhou) => {
      servidor.once('error', falhou);
      servidor.listen(PORTA_DO_APP_INSTALADO, '127.0.0.1', pronto);
    });
    this.#servidor = servidor;
  }

  async desligar() {
    const servidor = this.#servidor;
    this.#servidor = null;
    if (!servidor) return;
    servidor.closeAllConnections();
    await new Promise<void>((pronto) => servidor.close(() => pronto()));
  }
}
