// A configuração das formas de pagamento em edição (F5-T06.d, F13-T04; M12): segue o que chega do servidor até a 1ª
// mudança na tela; dali em diante, fica com o que foi digitado (antes, cada snapshot novo apagava a edição). Desde a
// F13-T04, o que chega são as formas gravadas (as entidades), e o que se edita, `{ ativo, tipo, valor }` por ajuste
// (`formularioDasFormas.ts`). Depois de salvar, volta a seguir o servidor, para a mudança de outro aparelho chegar à
// tela (conferência da R4, R-0117).
import { useMemo, useState } from 'react';

import type { ConfiguracaoDasFormas } from '../../dominio/configuracao';
import type { FormasDePagamento } from '../../dominio/formas';
import { formasDigitadas, type AjusteDigitadoDaForma, type FormasDigitadas } from './formularioDasFormas';

export type QualAjusteDaForma = 'taxa' | 'desconto';

/** O número digitado, como hoje: vírgula ou ponto, nunca negativo, inválido = 0. */
export const valorDigitado = (texto: string): number => Math.max(0, Number.parseFloat(texto.replace(',', '.')) || 0);

export function useConfigDasFormas(gravadas: ConfiguracaoDasFormas | null, formas: FormasDePagamento) {
  const [editada, setEditada] = useState<FormasDigitadas | null>(null);
  const doServidor = useMemo(() => formasDigitadas(gravadas, formas), [gravadas, formas]);
  const config = editada ?? doServidor;

  const mudar = (id: string, qual: QualAjusteDaForma, mudanca: Partial<AjusteDigitadoDaForma>) => {
    const forma = config[id];
    if (!forma) return;
    setEditada({ ...config, [id]: { ...forma, [qual]: { ...forma[qual], ...mudanca } } });
  };

  /** Depois de salvar: volta a mostrar o que chega do servidor. */
  const voltarAoServidor = () => setEditada(null);

  return { config, mudar, voltarAoServidor };
}
