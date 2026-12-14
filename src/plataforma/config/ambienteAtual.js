// Configuração do ambiente em uso (F0-T04). Vem de `import.meta.env`, carregado pelo modo do Vite:
// `.env.production` (build normal), `.env.emulator` (`npm run dev`) e `.env.hml` (homologação).
// Se a configuração for proibida, mostra o motivo na tela e interrompe o app antes do Firebase.
import { lerAmbiente, motivoParaBloquear } from './ambiente.js';

/**
 * Mostra uma falha que impede o app de abrir e interrompe a execução.
 * @param {string} mensagem
 * @returns {never}
 */
export function falhaFatal(mensagem) {
  const raiz = typeof document === 'undefined' ? null : document.getElementById('root');
  if (raiz) {
    const aviso = document.createElement('pre');
    aviso.setAttribute('role', 'alert');
    aviso.style.cssText =
      'white-space:pre-wrap;margin:24px;font:15px/1.5 system-ui,sans-serif;color:var(--cor-falha-fatal)';
    aviso.textContent = mensagem;
    raiz.replaceChildren(aviso);
  }
  throw new Error(mensagem);
}

/** @type {import('./ambiente.js').Ambiente} */
let configuracao;
try {
  configuracao = lerAmbiente(import.meta.env);
} catch (erro) {
  falhaFatal(erro.message);
}
const motivo = motivoParaBloquear({
  ambiente: configuracao,
  desenvolvimento: import.meta.env.DEV,
  hostname: typeof location === 'undefined' ? '' : location.hostname,
});
if (motivo) falhaFatal(motivo);

export const ambiente = Object.freeze(configuracao);
