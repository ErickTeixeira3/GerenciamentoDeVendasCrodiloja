// Projeto, portas e processos do emulador (F0-T05, R-0016), antes conferidos à mão (F0-T09).
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { apagarPastaTemporaria, pastaTemporaria } from '../../tests/suporte/pastaTemporaria';
import {
  aguardarEmuladores,
  configuracaoDoEmulador,
  emuladoresDoFirebaseJson,
  instanciaDe,
  pidDaInstancia,
  portaLivre,
  portasDe,
  PROJETO_PADRAO,
} from './portas.mjs';

const EMULADORES = emuladoresDoFirebaseJson();

describe('configuracaoDoEmulador', () => {
  it('sem variáveis, usa a instância 0, o projeto padrão e as portas do firebase.json', () => {
    const { projeto, deslocamento, emuladores } = configuracaoDoEmulador({}, EMULADORES);
    expect(projeto).toBe(PROJETO_PADRAO);
    expect(deslocamento).toBe(0);
    expect(emuladores).toEqual(EMULADORES);
    expect([emuladores.firestore.port, emuladores.auth.port, emuladores.ui.port]).toEqual([8180, 9099, 4000]);
  });

  it('a instância soma 10 vezes o número a todas as portas, inclusive a do websocket, sem alterar a original', () => {
    const copia = structuredClone(EMULADORES);
    const { deslocamento, emuladores } = configuracaoDoEmulador({ CRODILOJA_EMU_INSTANCIA: '3' }, EMULADORES);
    expect(deslocamento).toBe(30);
    expect(portasDe(emuladores)).toEqual(portasDe(EMULADORES).map((porta: number) => porta + 30));
    expect(EMULADORES).toEqual(copia);
  });

  it('nenhuma porta se repete dentro de uma instância nem entre as 10 instâncias', () => {
    const todas = Array.from({ length: 10 }, (_, n) =>
      portasDe(configuracaoDoEmulador({ CRODILOJA_EMU_INSTANCIA: String(n) }, EMULADORES).emuladores),
    ).flat();
    expect(todas).toHaveLength(10 * portasDe(EMULADORES).length);
    expect(new Set(todas).size).toBe(todas.length);
    expect(todas).not.toContain(8080); // a porta padrão do Firestore costuma estar ocupada (R-0016)
  });

  it.each(['-1', '10', '1.5', 'a', '2a'])('recusa a instância "%s"', (instancia) => {
    expect(() => configuracaoDoEmulador({ CRODILOJA_EMU_INSTANCIA: instancia }, EMULADORES)).toThrow(
      'CRODILOJA_EMU_INSTANCIA precisa ser um inteiro de 0 a 9.',
    );
  });

  it.each(['crodiloja-599eb', 'crodiloja-hml', 'demo-ABC', 'demo-', 'demo_x', 'demo-a b'])(
    'recusa o projeto "%s": só aceita demo-…',
    (projeto) => {
      expect(() => configuracaoDoEmulador({ CRODILOJA_EMU_PROJETO: projeto }, EMULADORES)).toThrow(
        `CRODILOJA_EMU_PROJETO precisa ser "demo-" seguido de letras minúsculas, números ou hífens, e veio "${projeto}".`,
      );
    },
  );

  it('aceita um projeto demo- próprio', () => {
    expect(configuracaoDoEmulador({ CRODILOJA_EMU_PROJETO: 'demo-teste-3' }, EMULADORES).projeto).toBe('demo-teste-3');
  });
});

describe('instanciaDe', () => {
  it('sem interface, a porta da interface não conta e a pasta fica no temporário, por projeto e deslocamento', () => {
    const env = { CRODILOJA_EMU_INSTANCIA: '7', CRODILOJA_EMU_PROJETO: 'demo-vitest-portas' };
    const { emuladores, pasta } = instanciaDe(env, { semInterface: true });
    try {
      expect(emuladores.ui.enabled).toBe(false);
      expect(portasDe(emuladores)).not.toContain(4070);
      expect(portasDe(emuladores)).toContain(8250);
      expect(path.basename(pasta)).toBe('demo-vitest-portas-70');
    } finally {
      fs.rmdirSync(pasta); // só a pasta vazia criada por este teste
    }
  });
});

describe('pidDaInstancia', () => {
  let pasta = '';
  afterEach(() => {
    if (pasta) apagarPastaTemporaria(pasta);
    pasta = '';
  });

  it('sem registro, não há PID', () => {
    pasta = pastaTemporaria();
    expect(pidDaInstancia(pasta)).toBeNull();
  });

  it('descarta um registro inválido', () => {
    pasta = pastaTemporaria();
    fs.writeFileSync(path.join(pasta, 'pid'), 'abc');
    expect(pidDaInstancia(pasta)).toBeNull();
    expect(fs.existsSync(path.join(pasta, 'pid'))).toBe(false);
  });

  it('nunca devolve o PID de outro programa: descarta o registro se o processo não for o emulador da pasta', () => {
    pasta = pastaTemporaria();
    fs.writeFileSync(path.join(pasta, 'pid'), String(process.pid)); // este processo existe, mas não é o emulador
    expect(pidDaInstancia(pasta)).toBeNull();
    expect(fs.existsSync(path.join(pasta, 'pid'))).toBe(false);
  }, 30_000);
});

/** Servidor HTTP local numa porta livre qualquer. */
async function servidorLocal() {
  const servidor = http.createServer((_, resposta) => resposta.end('Ok'));
  await new Promise<void>((pronto) => servidor.listen(0, '127.0.0.1', pronto));
  const { port } = servidor.address() as AddressInfo;
  const fechar = () => new Promise<void>((pronto) => servidor.close(() => pronto()));
  return { port, fechar };
}

describe('portaLivre', () => {
  it('diz se a porta está ocupada em 127.0.0.1', async () => {
    const { port, fechar } = await servidorLocal();
    expect(await portaLivre(port)).toBe(false);
    await fechar();
    expect(await portaLivre(port)).toBe(true);
  });
});

describe('aguardarEmuladores', () => {
  it('termina quando o emulador responde', async () => {
    const { port, fechar } = await servidorLocal();
    try {
      await expect(
        aguardarEmuladores({ firestore: { host: '127.0.0.1', port } }, 'firestore', { tempoMaximoMs: 5000 }),
      ).resolves.toBeUndefined();
    } finally {
      await fechar();
    }
  });

  it('falha se o processo do emulador terminar antes de ficar pronto', async () => {
    const { port, fechar } = await servidorLocal();
    await fechar(); // porta livre: ninguém responde
    const processo = new EventEmitter();
    setTimeout(() => processo.emit('exit', 1), 50);
    await expect(
      aguardarEmuladores({ firestore: { host: '127.0.0.1', port } }, 'firestore', { processo, tempoMaximoMs: 5000 }),
    ).rejects.toThrow('O emulador terminou antes de ficar pronto (código 1).');
  });

  it('falha quando o tempo acaba', async () => {
    const { port, fechar } = await servidorLocal();
    await fechar();
    await expect(
      aguardarEmuladores({ firestore: { host: '127.0.0.1', port } }, 'firestore', { tempoMaximoMs: 700 }),
    ).rejects.toThrow('O emulador não ficou pronto em 0.7 s.');
  });
});
