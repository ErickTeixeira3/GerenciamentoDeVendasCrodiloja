// Conferência do formato em toda a suíte de integração (F14-T01; AF-26, D-100): nenhum fluxo no emulador (gravações
// pendentes, sem rede, dois aparelhos) pode deixar um documento que a leitura do app acuse como fora do formato.
import { afterEach } from 'vitest';

import { problemasDeFormato } from './suporte';

afterEach(() => {
  const problemas = problemasDeFormato.splice(0);
  if (problemas.length > 0) throw new Error(`Documentos fora do formato:\n- ${problemas.join('\n- ')}`);
});
