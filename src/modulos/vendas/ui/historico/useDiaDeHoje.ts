// O dia de hoje no aparelho, que acompanha a virada do dia com a tela aberta (VENHIS-02, R-0117). Saiu do
// `useHistorico.ts` na F14-T05, sem mudança.
import { useEffect, useState } from 'react';

import { dataIsoLocal } from '@plataforma/dominio/datas';

const UM_MINUTO = 60_000;

export function useDiaDeHoje(): string {
  const [dia, setDia] = useState(() => dataIsoLocal(new Date()));
  useEffect(() => {
    const conferir = () => setDia(dataIsoLocal(new Date()));
    conferir();
    const relogio = setInterval(conferir, UM_MINUTO);
    document.addEventListener('visibilitychange', conferir);
    return () => {
      clearInterval(relogio);
      document.removeEventListener('visibilitychange', conferir);
    };
  }, []);
  return dia;
}
