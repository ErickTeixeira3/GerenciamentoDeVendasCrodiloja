// Indicador de carregamento (F5-T02.b). Com `rotulo`, é anunciado ao leitor de tela; sem ele, é decorativo (o botão
// ou a área em volta já dizem o que está acontecendo). Gira, salvo com "reduzir movimento" no aparelho.
import { Loader2 } from 'lucide-react';

import { classes } from './classes';
import css from './Spinner.module.css';

export interface SpinnerProps {
  readonly tamanho?: number;
  readonly rotulo?: string | undefined;
  readonly className?: string | undefined;
}

export function Spinner({ tamanho = 18, rotulo, className }: SpinnerProps) {
  const icone = <Loader2 size={tamanho} className={classes(css.icone, !rotulo && className)} aria-hidden="true" />;
  if (!rotulo) return icone;
  return (
    <output aria-label={rotulo} className={classes(css.comRotulo, className)}>
      {icone}
    </output>
  );
}
