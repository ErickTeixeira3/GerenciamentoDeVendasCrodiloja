// @vitest-environment jsdom
// A trava aplicada ao `import.meta.env` (F0-T04, R-0015): com uma configuração proibida, o app mostra o
// motivo na tela e para antes de iniciar o Firebase. No jsdom, o endereço é `localhost`.
import { screen } from '@testing-library/dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const BASE = {
  VITE_FIREBASE_API_KEY: 'chave',
  VITE_FIREBASE_AUTH_DOMAIN: 'dominio',
  VITE_FIREBASE_STORAGE_BUCKET: 'bucket',
  VITE_FIREBASE_MESSAGING_SENDER_ID: '1',
  VITE_FIREBASE_APP_ID: 'app',
};

async function importarCom(variaveis: Record<string, string>, desenvolvimento: boolean) {
  vi.resetModules();
  for (const [nome, valor] of Object.entries(variaveis)) vi.stubEnv(nome, valor);
  vi.stubEnv('DEV', desenvolvimento);
  return import('./ambienteAtual.js');
}

beforeEach(() => {
  document.body.innerHTML = '<div id="root"><p>app</p></div>';
});

describe('ambienteAtual', () => {
  it('no servidor local, recusa a produção e mostra o motivo no lugar do app', async () => {
    await expect(
      importarCom({ ...BASE, MODE: 'production', VITE_FIREBASE_PROJECT_ID: 'crodiloja-599eb' }, true),
    ).rejects.toThrow('O servidor local (dev ou preview) não pode usar o projeto de produção.');
    expect(screen.getByRole('alert')).toHaveTextContent('não pode usar o projeto de produção');
    expect(screen.queryByText('app')).not.toBeInTheDocument();
  });

  it('com uma variável faltando, mostra qual é', async () => {
    await expect(
      importarCom({ ...BASE, VITE_FIREBASE_APP_ID: '', MODE: 'hml', VITE_FIREBASE_PROJECT_ID: 'x' }, false),
    ).rejects.toThrow('Configuração ausente: VITE_FIREBASE_APP_ID no modo "hml".');
    expect(screen.getByRole('alert')).toHaveTextContent('VITE_FIREBASE_APP_ID');
  });

  it('no emulador com projeto demo-, entrega a configuração congelada e não mexe na tela', async () => {
    const { ambiente } = await importarCom(
      { ...BASE, MODE: 'emulator', VITE_FIREBASE_PROJECT_ID: 'demo-crodiloja', VITE_USAR_EMULADOR: 'true' },
      true,
    );
    expect(ambiente.firebase.projectId).toBe('demo-crodiloja');
    expect(Object.isFrozen(ambiente)).toBe(true);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
