// A entrada do app (F4-T02.d; antes `src/main.jsx`).
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import '@plataforma/ui/estilos/tokens.css';
import '@plataforma/ui/estilos/base.css';
import { Rotas } from './router';
import { verificarEmulador } from '@plataforma/config/ambiente.js';
import { ambiente, falhaFatal } from '@plataforma/config/ambienteAtual.js';

function iniciar() {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <Rotas />
    </StrictMode>,
  );
}

// Com o emulador (npm run dev), o app só abre se ele estiver rodando (F0-T04).
// No build de produção a condição vira `false` e o Vite remove este trecho.
if (import.meta.env.VITE_USAR_EMULADOR === 'true') {
  verificarEmulador(ambiente.emulador).then(iniciar, (erro: Error) => falhaFatal(erro.message));
} else {
  iniciar();
}
