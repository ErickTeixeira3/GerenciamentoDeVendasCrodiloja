// Botão (F5-T02.b) com as variantes das telas de hoje: primária (ação principal), secundária (ação de linha, como
// "Pausar"), contorno ("Limpar filtros"), perigo (excluir) e fantasma (só o ícone). Carregando, fica travado e
// mostra o `Spinner` no lugar do ícone. O `type` padrão é `button`, para não enviar formulários sem querer.
import type { ButtonHTMLAttributes, ReactNode } from 'react';

import { classes } from './classes';
import { Spinner } from './Spinner';
import css from './Button.module.css';

export type VarianteDoBotao = 'primaria' | 'secundaria' | 'contorno' | 'perigo' | 'fantasma';
export type TamanhoDoBotao = 'pequeno' | 'medio' | 'grande';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variante?: VarianteDoBotao;
  readonly tamanho?: TamanhoDoBotao;
  /** Cantos totalmente arredondados. */
  readonly pilula?: boolean;
  readonly larguraTotal?: boolean;
  readonly icone?: ReactNode;
  readonly carregando?: boolean;
}

export function Button({
  variante = 'primaria',
  tamanho = 'medio',
  pilula = false,
  larguraTotal = false,
  icone,
  carregando = false,
  type = 'button',
  disabled,
  className,
  children,
  ...resto
}: ButtonProps) {
  return (
    <button
      {...resto}
      type={type}
      disabled={disabled === true || carregando}
      aria-busy={carregando || undefined}
      className={classes(
        css.botao,
        css[variante],
        css[tamanho],
        pilula && css.pilula,
        larguraTotal && css.larguraTotal,
        className,
      )}
    >
      {carregando ? <Spinner tamanho={tamanho === 'pequeno' ? 13 : 16} /> : icone}
      {children}
    </button>
  );
}
