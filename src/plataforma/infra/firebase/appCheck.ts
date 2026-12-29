// App Check (F8-T04; DoD-08, RSK-09): provedor reCAPTCHA Enterprise com suporte a token de debug para o emulador e
// os testes E2E. Com `VITE_APP_CHECK_CHAVE_SITE` vazia, o App Check fica desligado e fora do bundle.
import type { FirebaseApp } from 'firebase/app';

export interface EnvAppCheck {
  readonly VITE_APP_CHECK_CHAVE_SITE?: string;
  readonly VITE_APP_CHECK_DEBUG_TOKEN?: string;
}

export interface SdkAppCheck {
  readonly initializeAppCheck: (
    app: FirebaseApp,
    options: { readonly provider: unknown; readonly isTokenAutoRefreshEnabled: boolean },
  ) => unknown;
  readonly ReCaptchaEnterpriseProvider: new (siteKey: string) => unknown;
}

interface GlobalComDebugToken {
  FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean | string;
}

/**
 * Configura o token de debug (quando definido) e inicializa o App Check com reCAPTCHA Enterprise.
 * Retorna `true` se o App Check foi agendado/inicializado, `false` quando desligado.
 */
export function configurarAppCheck(
  app: FirebaseApp,
  env: EnvAppCheck,
  opcoes: {
    readonly globalObj?: GlobalComDebugToken;
    readonly carregarSdk?: () => Promise<SdkAppCheck>;
  } = {},
): boolean {
  const chave = env.VITE_APP_CHECK_CHAVE_SITE?.trim();
  if (!chave) return false;

  const debug = env.VITE_APP_CHECK_DEBUG_TOKEN?.trim();
  const alvo = opcoes.globalObj ?? (typeof self !== 'undefined' ? (self as unknown as GlobalComDebugToken) : undefined);
  if (debug && alvo) {
    alvo.FIREBASE_APPCHECK_DEBUG_TOKEN = debug === 'true' ? true : debug;
  }

  const carregar = opcoes.carregarSdk ?? (() => import('firebase/app-check') as Promise<SdkAppCheck>);
  void carregar().then(
    ({ initializeAppCheck, ReCaptchaEnterpriseProvider }) =>
      initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(chave), isTokenAutoRefreshEnabled: true }),
    // Sem o SDK (sem rede ao abrir, por exemplo), o app segue sem o App Check, em monitoramento (F14-T05).
    (erro: unknown) => console.error('App Check: o SDK não carregou.', erro),
  );
  return true;
}
