// Barra de abas (F5-T02.b). Variantes das telas de hoje: `pilula` (as abas de Produtos e de Preços, numa caixa; a
// ativa com a cor primária), em dois tamanhos, e `sublinhado` (as abas dentro de um modal, como as da regra de preço).
// Cada aba é um botão (os testes de caracterização e o leitor de tela a acham como botão) com `aria-pressed`, e a
// barra é um grupo com nome (`<fieldset>`). A contagem opcional aparece numa etiqueta ao lado do texto; com `ocultarZero`, some no 0.
import type { ReactNode } from 'react';

import { classes } from './classes';
import css from './Tabs.module.css';

export interface Aba<T extends string> {
  readonly id: T;
  readonly rotulo: ReactNode;
  readonly icone?: ReactNode;
  readonly contagem?: number | undefined;
}

export interface TabsProps<T extends string> {
  readonly abas: ReadonlyArray<Aba<T>>;
  readonly ativa: T;
  readonly aoMudar: (id: T) => void;
  readonly rotulo: string;
  readonly variante?: 'pilula' | 'sublinhado';
  readonly tamanho?: 'medio' | 'grande';
  readonly ocultarZero?: boolean;
  readonly className?: string | undefined;
}

export function Tabs<T extends string>({
  abas,
  ativa,
  aoMudar,
  rotulo,
  variante = 'pilula',
  tamanho = 'medio',
  ocultarZero = false,
  className,
}: TabsProps<T>) {
  return (
    <fieldset aria-label={rotulo} className={classes(css.barra, css[variante], css[tamanho], className)}>
      {abas.map((aba) => {
        const mostrarContagem = aba.contagem !== undefined && !(ocultarZero && aba.contagem === 0);
        return (
          <button
            key={aba.id}
            type="button"
            aria-pressed={aba.id === ativa}
            onClick={() => aoMudar(aba.id)}
            className={css.aba}
          >
            {aba.icone}
            <span>{aba.rotulo}</span>
            {mostrarContagem && <span className={css.contagem}>{aba.contagem}</span>}
          </button>
        );
      })}
    </fieldset>
  );
}
