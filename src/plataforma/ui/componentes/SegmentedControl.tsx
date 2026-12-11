// Escolha entre poucas opções lado a lado (F5-T02.b), como o "% | R$" de hoje. Variantes: `bloco` (as opções numa
// caixa, a escolhida em destaque; regra de preço) e `separada` (cada opção com a própria borda; promoção e formas de
// pagamento). A cor da escolhida é a primária, ou `corAtiva` (a cor da forma de pagamento). Cada opção é um botão
// com `aria-pressed`, num grupo com nome (`<fieldset>`).
import type { CSSProperties, ReactNode } from 'react';

import { classes } from './classes';
import css from './SegmentedControl.module.css';

export interface OpcaoSegmentada<T extends string> {
  readonly valor: T;
  readonly rotulo: ReactNode;
  readonly titulo?: string;
}

export interface SegmentedControlProps<T extends string> {
  readonly opcoes: ReadonlyArray<OpcaoSegmentada<T>>;
  readonly valor: T;
  readonly aoMudar: (valor: T) => void;
  readonly rotulo: string;
  readonly variante?: 'bloco' | 'separada';
  readonly corAtiva?: string | undefined;
  readonly desabilitado?: boolean;
  readonly className?: string | undefined;
}

export function SegmentedControl<T extends string>({
  opcoes,
  valor,
  aoMudar,
  rotulo,
  variante = 'bloco',
  corAtiva,
  desabilitado = false,
  className,
}: SegmentedControlProps<T>) {
  return (
    <fieldset
      aria-label={rotulo}
      className={classes(css.grupo, css[variante], className)}
      style={{ '--cor-ativa': corAtiva } as CSSProperties}
    >
      {opcoes.map((opcao) => (
        <button
          key={opcao.valor}
          type="button"
          title={opcao.titulo}
          aria-pressed={opcao.valor === valor}
          disabled={desabilitado}
          onClick={() => aoMudar(opcao.valor)}
          className={css.opcao}
        >
          {opcao.rotulo}
        </button>
      ))}
    </fieldset>
  );
}
