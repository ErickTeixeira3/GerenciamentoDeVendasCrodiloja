// Ajuste ↔ o formato que as telas de hoje editam (`{ tipo: 'pct' | 'val', valor }`, em % ou reais), para os adaptadores
// v2 → tela (F6-T02; D-84). A ida (tela → Ajuste) é a `ajusteDeLegado`.
import { reaisDeCentavos, type Ajuste } from './dinheiro';

export interface AjusteDaTelaV1 {
  readonly tipo: 'pct' | 'val';
  readonly valor: number;
}

/** 1.250 bp → 12,5 (%); 1.990 centavos → 19,9 (R$). */
export const ajusteParaTelaV1 = (ajuste: Ajuste): AjusteDaTelaV1 =>
  ajuste.modo === 'percentual'
    ? { tipo: 'pct', valor: ajuste.bp / 100 }
    : { tipo: 'val', valor: reaisDeCentavos(ajuste.centavos) };
