// Travas de ambiente (F0-T04, R-0015), antes conferidas por script avulso (F0-T09).
import { describe, expect, it, vi } from 'vitest';
import { enderecoLocal, lerAmbiente, motivoParaBloquear, PROJETO_PRODUCAO, verificarEmulador } from './ambiente.js';

const ENV_PRODUCAO = {
  MODE: 'production',
  VITE_FIREBASE_API_KEY: 'chave',
  VITE_FIREBASE_AUTH_DOMAIN: `${PROJETO_PRODUCAO}.firebaseapp.com`,
  VITE_FIREBASE_PROJECT_ID: PROJETO_PRODUCAO,
  VITE_FIREBASE_STORAGE_BUCKET: 'bucket',
  VITE_FIREBASE_MESSAGING_SENDER_ID: '1',
  VITE_FIREBASE_APP_ID: 'app',
};
const ENV_EMULADOR = {
  ...ENV_PRODUCAO,
  MODE: 'emulator',
  VITE_FIREBASE_PROJECT_ID: 'demo-crodiloja',
  VITE_USAR_EMULADOR: 'true',
};
const OBRIGATORIAS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
];

describe('lerAmbiente', () => {
  it.each(OBRIGATORIAS)('diz que %s falta e qual arquivo conferir', (variavel) => {
    expect(() => lerAmbiente({ ...ENV_PRODUCAO, MODE: 'hml', [variavel]: '' })).toThrow(
      `Configuração ausente: ${variavel} no modo "hml". Confira o arquivo .env.hml.`,
    );
  });

  it('só inclui o measurementId quando ele existe', () => {
    expect(lerAmbiente(ENV_PRODUCAO).firebase).not.toHaveProperty('measurementId');
    expect(lerAmbiente({ ...ENV_PRODUCAO, VITE_FIREBASE_MEASUREMENT_ID: 'G-1' }).firebase.measurementId).toBe('G-1');
  });

  it('usa as portas padrão do emulador: Firestore 8180 e Auth 9099, em 127.0.0.1', () => {
    expect(lerAmbiente(ENV_EMULADOR).emulador).toEqual({ host: '127.0.0.1', portaFirestore: 8180, portaAuth: 9099 });
  });

  it('aceita host e portas vindos das variáveis', () => {
    const env = {
      ...ENV_EMULADOR,
      VITE_EMULADOR_HOST: 'localhost',
      VITE_EMULADOR_PORTA_FIRESTORE: '8190',
      VITE_EMULADOR_PORTA_AUTH: '9109',
    };
    expect(lerAmbiente(env).emulador).toEqual({ host: 'localhost', portaFirestore: 8190, portaAuth: 9109 });
  });

  it('só liga o emulador com "true"', () => {
    expect(lerAmbiente(ENV_EMULADOR).usarEmulador).toBe(true);
    expect(lerAmbiente({ ...ENV_EMULADOR, VITE_USAR_EMULADOR: 'sim' }).usarEmulador).toBe(false);
  });
});

describe('enderecoLocal', () => {
  it.each([
    'localhost',
    '127.0.0.1',
    '0.0.0.0',
    '::1',
    '[::1]',
    '10.0.0.5',
    '192.168.1.20',
    '172.16.0.1',
    '172.31.255.1',
    'tablet.local',
  ])('%s é local', (hostname) => expect(enderecoLocal(hostname)).toBe(true));
  it.each([
    `${PROJETO_PRODUCAO}.web.app`,
    `${PROJETO_PRODUCAO}.firebaseapp.com`,
    '172.15.0.1',
    '172.32.0.1',
    '8.8.8.8',
  ])('%s não é local', (hostname) => expect(enderecoLocal(hostname)).toBe(false));
});

describe('motivoParaBloquear', () => {
  const producao = lerAmbiente(ENV_PRODUCAO);
  const emulador = lerAmbiente(ENV_EMULADOR);

  it('recusa a produção no servidor local (dev ou preview), em qualquer endereço', () => {
    for (const hostname of ['localhost', `${PROJETO_PRODUCAO}.web.app`]) {
      expect(motivoParaBloquear({ ambiente: producao, desenvolvimento: true, hostname })).toBe(
        'O servidor local (dev ou preview) não pode usar o projeto de produção. Use "npm run dev", que aponta para o emulador.',
      );
    }
  });

  it('recusa a versão de produção num endereço local', () => {
    expect(motivoParaBloquear({ ambiente: producao, desenvolvimento: false, hostname: 'localhost' })).toContain(
      'A configuração de produção não roda em localhost.',
    );
  });

  it('aceita a produção no domínio publicado', () => {
    expect(
      motivoParaBloquear({ ambiente: producao, desenvolvimento: false, hostname: `${PROJETO_PRODUCAO}.web.app` }),
    ).toBeNull();
  });

  it('aceita o emulador com um projeto demo-', () => {
    expect(motivoParaBloquear({ ambiente: emulador, desenvolvimento: true, hostname: 'localhost' })).toBeNull();
  });

  it('recusa o emulador com um projeto real', () => {
    const real = lerAmbiente({ ...ENV_EMULADOR, VITE_FIREBASE_PROJECT_ID: 'crodiloja-hml' });
    expect(motivoParaBloquear({ ambiente: real, desenvolvimento: true, hostname: 'localhost' })).toBe(
      'O emulador só aceita projetos "demo-…", e o configurado é "crodiloja-hml".',
    );
  });
});

describe('verificarEmulador', () => {
  const emulador = { host: '127.0.0.1', portaFirestore: 8180, portaAuth: 9099 };

  it('resolve quando o Firestore e o Auth respondem', async () => {
    const buscar = vi.fn<typeof fetch>().mockResolvedValue(new Response('Ok'));
    await expect(verificarEmulador(emulador, buscar)).resolves.toBeUndefined();
    expect(buscar.mock.calls.map(([url]) => url)).toEqual(['http://127.0.0.1:8180/', 'http://127.0.0.1:9099/']);
  });

  it('diz qual emulador não responde, em que porta e o comando para subir', async () => {
    const buscar = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('Ok'))
      .mockRejectedValueOnce(new TypeError('fetch failed'));
    await expect(verificarEmulador(emulador, buscar)).rejects.toThrow(
      'O emulador do Auth não responde em 127.0.0.1:9099. Rode "npm run emu" em outro terminal e recarregue a página.',
    );
  });
});
