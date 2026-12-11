// Indicador (F5-T02.b; o `.card-kpi` de hoje): o ícone num quadrado colorido, o rótulo em caixa alta e o valor. Os
// tons são os das telas de hoje (Vendas e Preços).
import type { ReactNode } from 'react';

import { classes } from './classes';
import css from './KpiCard.module.css';

export type TomDoKpi = 'primaria' | 'ceu' | 'fucsia' | 'verde' | 'roxo' | 'azul' | 'amarelo';

export interface KpiCardProps {
  readonly rotulo: ReactNode;
  readonly valor: ReactNode;
  readonly icone: ReactNode;
  readonly tom?: TomDoKpi;
  readonly detalhe?: ReactNode;
  readonly className?: string | undefined;
}

export function KpiCard({ rotulo, valor, icone, tom = 'primaria', detalhe, className }: KpiCardProps) {
  return (
    <div className={classes(css.cartao, className)}>
      <div className={classes(css.icone, css[tom])} aria-hidden="true">
        {icone}
      </div>
      <div>
        <div className={css.rotulo}>{rotulo}</div>
        <div className={css.valor}>{valor}</div>
        {detalhe}
      </div>
    </div>
  );
}
