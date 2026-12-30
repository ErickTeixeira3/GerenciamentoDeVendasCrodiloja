// A entrada do app (F4-T02.d; antes `src/main.jsx`).
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/inter/latin-800.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import '@plataforma/ui/estilos/tokens.css';
import '@plataforma/ui/estilos/base.css';
import { iniciarPwa } from './pwa';
import { Rotas } from './router';
import { verificarEmulador } from '@plataforma/config/ambiente';
import { ambiente, falhaFatal } from '@plataforma/config/ambienteAtual';

void iniciarPwa();

function iniciar() {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <Rotas />
    </StrictMode>,
  );
}

// Com o emulador (npm run dev), o app só abre se ele estiver rodando (F0-T04).
// No build de produção a condição vira `false` e o Vite remove este trecho. O build do E2E do app instalado abre sem
// conferir, como o publicado, para provar a abertura sem rede (F15-T05.d, AF-65).
if (import.meta.env.VITE_USAR_EMULADOR === 'true' && import.meta.env.VITE_PWA_NO_EMULADOR !== 'true') {
  verificarEmulador(ambiente.emulador).then(iniciar, (erro: Error) => falhaFatal(erro.message));
} else {
  iniciar();
}
