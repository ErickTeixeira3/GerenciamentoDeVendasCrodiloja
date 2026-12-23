// O formato de hoje da configuração das formas (F13-T01; D-84, D-97; provisório até a F13-T05): o adaptador que estava
// na infra (`formasParaTelaV1`) monta, das formas gravadas, o que o PDV ainda recebe (a aba das formas lê as entidades
// desde a F13-T04):
// `{ forma: { taxa, desconto } }` com `{ ativo, tipo, valor }` (% ou reais). Sem documento, as 4 formas desligadas.
import { ajusteParaTelaV1 } from '@plataforma/dominio/ajusteDaTelaV1';
import type { AjusteDaForma, ConfiguracaoDasFormas } from '../dominio/configuracao';
import type { ConfigDeTelaV1 } from './stores';

export const formasPadraoParaTelaV1 = (): Record<string, { ativo: boolean; tipo: string; valor: number }> => ({
  pix: { ativo: false, tipo: 'pct', valor: 0 },
  dinheiro: { ativo: false, tipo: 'pct', valor: 0 },
  debito: { ativo: false, tipo: 'pct', valor: 0 },
  credito: { ativo: false, tipo: 'pct', valor: 0 },
});

const ajusteDaTelaV1 = (a: AjusteDaForma) => ({ ativo: a.ativo, ...ajusteParaTelaV1(a.ajuste) });

export function formasParaTelaV1(config: ConfiguracaoDasFormas | null): ConfigDeTelaV1 {
  if (!config) return formasPadraoParaTelaV1();
  return Object.fromEntries(
    Object.entries(config).map(([forma, f]) => [
      forma,
      { taxa: ajusteDaTelaV1(f.taxa), desconto: ajusteDaTelaV1(f.desconto) },
    ]),
  );
}
