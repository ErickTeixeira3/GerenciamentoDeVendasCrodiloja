// Etiqueta (F5-T02.b; a `.badge` de hoje): neutra ou primária, em três tamanhos (10, 11 e 12 px, os das telas).
import type { ReactNode } from 'react';

import { classes } from './classes';
import css from './Badge.module.css';

export interface BadgeProps {
  readonly children: ReactNode;
  readonly variante?: 'neutra' | 'primaria' | 'sucesso' | 'alerta' | 'perigo';
  readonly tamanho?: 'pequeno' | 'medio' | 'grande';
  readonly destaque?: boolean;
  readonly title?: string | undefined;
  readonly className?: string | undefined;
}

export function Badge({
  children,
  variante = 'neutra',
  tamanho = 'grande',
  destaque = false,
  title,
  className,
}: BadgeProps) {
  return (
    <span
      title={title}
      className={classes(css.etiqueta, css[variante], css[tamanho], destaque && css.destaque, className)}
    >
      {children}
    </span>
  );
}
