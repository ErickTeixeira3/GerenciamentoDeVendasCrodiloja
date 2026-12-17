import type { FirebaseApp } from 'firebase/app';
import { describe, expect, it, vi } from 'vitest';

import { configurarAppCheck, type SdkAppCheck } from './appCheck';

const APP_FAKE = { name: 'teste' } as FirebaseApp;

describe('configurarAppCheck (F8-T04)', () => {
  it('não inicializa quando VITE_APP_CHECK_CHAVE_SITE está vazia', () => {
    const carregarSdk = vi.fn<() => Promise<SdkAppCheck>>();
    const globalObj: { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean | string } = {};
    expect(configurarAppCheck(APP_FAKE, { VITE_APP_CHECK_CHAVE_SITE: '' }, { globalObj, carregarSdk })).toBe(false);
    expect(carregarSdk).not.toHaveBeenCalled();
    expect(globalObj.FIREBASE_APPCHECK_DEBUG_TOKEN).toBeUndefined();
  });

  it('inicializa com ReCaptchaEnterpriseProvider e auto-refresh quando há chave', async () => {
    const initializeAppCheck = vi.fn<SdkAppCheck['initializeAppCheck']>();
    class FakeProvider {
      constructor(readonly chave: string) {}
    }
    const carregarSdk = vi.fn<() => Promise<SdkAppCheck>>(async () => ({
      initializeAppCheck,
      ReCaptchaEnterpriseProvider: FakeProvider,
    }));
    const globalObj: { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean | string } = {};

    expect(
      configurarAppCheck(APP_FAKE, { VITE_APP_CHECK_CHAVE_SITE: 'chave-site-123' }, { globalObj, carregarSdk }),
    ).toBe(true);
    await Promise.resolve();
    expect(globalObj.FIREBASE_APPCHECK_DEBUG_TOKEN).toBeUndefined();
    expect(initializeAppCheck).toHaveBeenCalledWith(APP_FAKE, {
      provider: expect.objectContaining({ chave: 'chave-site-123' }),
      isTokenAutoRefreshEnabled: true,
    });
  });

  it('configura token de debug booleano ou fixo antes de inicializar (emulador e E2E)', async () => {
    const initializeAppCheck = vi.fn<SdkAppCheck['initializeAppCheck']>();
    class FakeProvider {
      constructor(readonly chave: string) {}
    }
    const carregarSdk = vi.fn<() => Promise<SdkAppCheck>>(async () => ({
      initializeAppCheck,
      ReCaptchaEnterpriseProvider: FakeProvider,
    }));

    const g1: { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean | string } = {};
    configurarAppCheck(
      APP_FAKE,
      { VITE_APP_CHECK_CHAVE_SITE: 'chave-1', VITE_APP_CHECK_DEBUG_TOKEN: 'true' },
      { globalObj: g1, carregarSdk },
    );
    expect(g1.FIREBASE_APPCHECK_DEBUG_TOKEN).toBe(true);

    const g2: { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean | string } = {};
    configurarAppCheck(
      APP_FAKE,
      { VITE_APP_CHECK_CHAVE_SITE: 'chave-1', VITE_APP_CHECK_DEBUG_TOKEN: 'debug-token-fixo' },
      { globalObj: g2, carregarSdk },
    );
    expect(g2.FIREBASE_APPCHECK_DEBUG_TOKEN).toBe('debug-token-fixo');
    await Promise.resolve();
    expect(initializeAppCheck).toHaveBeenCalledTimes(2);
  });
});
