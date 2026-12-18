// Configuração do ambiente em uso (F0-T04; convertido para TS strict na F10-T02). Vem de `import.meta.env`, carregado
// pelo modo do Vite: `.env.production` (build normal), `.env.emulator` (`npm run dev`) e `.env.hml` (homologação).
// Se a configuração for proibida, mostra o motivo na tela e interrompe o app antes do Firebase.
import { lerAmbiente, motivoParaBloquear, type Ambiente } from './ambiente';

/**
 * Mostra uma falha que impede o app de abrir e interrompe a execução.
 */
export function falhaFatal(mensagem: string): never {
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

let configuracao: Ambiente;
try {
  configuracao = lerAmbiente(import.meta.env);
} catch (erro) {
  falhaFatal(erro instanceof Error ? erro.message : String(erro));
}
const motivo = motivoParaBloquear({
  ambiente: configuracao,
  desenvolvimento: import.meta.env.DEV,
  hostname: typeof location === 'undefined' ? '' : location.hostname,
});
if (motivo) falhaFatal(motivo);

export const ambiente: Readonly<Ambiente> = Object.freeze(configuracao);
