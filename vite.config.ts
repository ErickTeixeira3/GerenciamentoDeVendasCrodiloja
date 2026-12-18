import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { versaoDoBuild } from './scripts/build/versao.mjs';
import { configuracaoDoEmulador } from './scripts/emu/portas.mjs';
import { lerAmbiente, motivoParaBloquear } from './src/plataforma/config/ambiente.ts';

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  // F0-T05: no modo emulador, o projeto e as portas vêm do firebase.json e das variáveis
  // CRODILOJA_EMU_*, as mesmas do `npm run emu`. Variáveis já definidas têm prioridade
  // sobre o .env, então o app recebe exatamente o que o emulador usa.
  if (mode === 'emulator') {
    const { projeto, emuladores } = configuracaoDoEmulador(process.env);
    process.env['VITE_FIREBASE_PROJECT_ID'] = projeto;
    process.env['VITE_EMULADOR_PORTA_FIRESTORE'] = String(emuladores.firestore.port);
    process.env['VITE_EMULADOR_PORTA_AUTH'] = String(emuladores.auth.port);
  }

  // F0-T14: versão e commit do build, exibidos no app. Uma VITE_APP_VERSION já definida tem prioridade.
  process.env['VITE_APP_VERSION'] ??= versaoDoBuild();

  // F0-T04: falha já no terminal se faltar variável do modo ou se o servidor local
  // (dev ou preview) for usar o projeto de produção. O app repete a checagem no navegador.
  const ambiente = lerAmbiente({ ...loadEnv(mode, process.cwd(), 'VITE_'), MODE: mode });
  const motivo = motivoParaBloquear({ ambiente, desenvolvimento: command === 'serve', hostname: '' });
  if (motivo) throw new Error(motivo);

  return {
    plugins: [
      react(),
      VitePWA({
        registerType: 'prompt',
        manifest: false,
        injectRegister: false,
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,woff2,webmanifest}'],
          navigateFallback: '/index.html',
          cleanupOutdatedCaches: true,
          maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        },
      }),
    ],
    // F4-T04 (DoD-16, D-79): blocos estáveis para o React e o Firebase (mudam pouco e ficam no cache do navegador
    // entre releases), o Firestore separado do Auth (o login não o baixa) e o manifesto, que o `check:bundle` lê
    // para medir a abertura e cada seção (`.size-limit.mjs`). O Hosting não publica o manifesto (`**/.*`).
    build: {
      manifest: true,
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              // O núcleo do Firebase e o Auth (a abertura); o Firestore usa o mesmo núcleo, que fica aqui.
              {
                name: 'firebase',
                test: /node_modules[\\/](@firebase[\\/](app|auth|component|logger|util)|firebase[\\/](app|auth)|idb)[\\/]/,
                priority: 30,
              },
              { name: 'firestore', test: /node_modules[\\/](@firebase|firebase)[\\/]/, priority: 20 },
              { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler|react-router)[\\/]/, priority: 10 },
            ],
          },
        },
      },
    },
    // F0-T09: os atalhos @app, @plataforma e @modulos vêm só do tsconfig.json (plano §4.4).
    resolve: { tsconfigPaths: true },
  };
});
