// O router do app (F4-T02; plano §4.5): React Router no modo history, declarativo; o Hosting reescreve tudo para o
// `index.html`. Sem o modo *data* (`createBrowserRouter`): os dados vêm das stores da sessão, não de loaders, e ele
// custava 17 kB a mais com gzip (R-0078). A carga sob demanda da F4-T04 usa o `telaSobDemanda`.
// Até a F4-T08, o shell (`App.jsx`) lê a seção da URL (`rotas.ts`).
import { BrowserRouter } from 'react-router';

import App from './App';
import { ConexaoProvider } from './providers/ConexaoProvider';
import { TemaProvider } from './providers/TemaProvider';

export function Rotas() {
  return (
    <BrowserRouter>
      <ConexaoProvider>
        <TemaProvider>
          <App />
        </TemaProvider>
      </ConexaoProvider>
    </BrowserRouter>
  );
}
