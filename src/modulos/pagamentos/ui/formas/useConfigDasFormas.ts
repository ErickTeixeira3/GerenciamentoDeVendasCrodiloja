// A configuração das formas de pagamento em edição (F5-T06.d; M12): segue o que chega do servidor até a 1ª mudança na
// tela; dali em diante, fica com o que foi digitado (antes, cada snapshot novo apagava a edição). Os valores ficam no
// formato de hoje (D-82): `{ taxa, desconto }` por forma, com `{ ativo, tipo, valor }`. Depois de salvar, volta a seguir
// o servidor, para a mudança de outro aparelho chegar à tela (conferência da R4, R-0117).
import { useMemo, useState } from 'react';

import { normalizarFormasV1, type AjusteV1, type ConfigDaFormaV1 } from '../../dominio/configuracao';
import type { ConfigDeTelaV1 } from '../stores';

export type QualAjusteDaForma = 'taxa' | 'desconto';
export type ConfigDasFormasV1 = Readonly<Record<string, ConfigDaFormaV1>>;

/** O número digitado, como hoje: vírgula ou ponto, nunca negativo, inválido = 0. */
export const valorDigitado = (texto: string): number => Math.max(0, Number.parseFloat(texto.replace(',', '.')) || 0);

export function useConfigDasFormas(gravada: ConfigDeTelaV1) {
  const [editada, setEditada] = useState<ConfigDasFormasV1 | null>(null);
  const doServidor = useMemo(() => normalizarFormasV1(gravada), [gravada]);
  const config = editada ?? doServidor;

  const mudar = (id: string, qual: QualAjusteDaForma, mudanca: Partial<AjusteV1>) => {
    const forma = config[id];
    if (!forma) return;
    setEditada({ ...config, [id]: { ...forma, [qual]: { ...forma[qual], ...mudanca } } });
  };

  /** Depois de salvar: volta a mostrar o que chega do servidor. */
  const voltarAoServidor = () => setEditada(null);

  return { config, mudar, voltarAoServidor };
}
