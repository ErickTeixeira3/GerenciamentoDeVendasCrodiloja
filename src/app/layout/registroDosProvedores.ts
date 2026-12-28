// O registro dos provedores das telas no shell (F14-T02.e; D-73; AF-29): os dos módulos de hoje, na ordem em que o
// `AppShell` os aninhava, e os que um módulo novo registrar antes de congelar. Os componentes ficam em
// `provedoresDoShell.tsx`.
import { criarRegistro } from '@plataforma/registros/registro';

import {
  AdminNoShell,
  EmpresaNoShell,
  EquipeNoShell,
  HistoricoNoShell,
  PdvNoShell,
  PrecosNoShell,
  ProdutosNoShell,
  type ProvedorDoShell,
  type ProvedoresDoShell,
} from './provedoresDoShell';

/**
 * Os provedores dos módulos de hoje, na ordem em que envolviam as telas, mais os que `registrar` acrescentar antes de
 * congelar (um módulo novo, ou o teste de extensibilidade).
 */
export function montarProvedoresDoShell(
  registrar: (r: ProvedoresDoShell) => void = () => undefined,
): ProvedoresDoShell {
  const provedores = criarRegistro<ProvedorDoShell>('app.provedoresDoShell')
    .registrar('vendas.pdv', { Provedor: PdvNoShell })
    .registrar('vendas.historico', { Provedor: HistoricoNoShell })
    .registrar('precos', { Provedor: PrecosNoShell })
    .registrar('produtos', { Provedor: ProdutosNoShell })
    .registrar('equipe', { Provedor: EquipeNoShell })
    .registrar('empresa', { Provedor: EmpresaNoShell })
    .registrar('admin', { Provedor: AdminNoShell });
  registrar(provedores);
  return provedores.congelar();
}

export const PROVEDORES_DO_SHELL: ProvedoresDoShell = montarProvedoresDoShell();
