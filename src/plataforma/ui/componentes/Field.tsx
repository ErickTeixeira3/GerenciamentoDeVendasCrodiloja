// Campo de formulário (F5-T02.b): rótulo, o controle, a ajuda e o erro, ligados pelos ids. O controle vem por uma
// função, que recebe o `id` e os atributos de descrição e de inválido para repassar ao `<input>`, `<select>` ou
// componente de campo. Os estilos daqui têm peso mínimo (`:where`): a classe da tela, em `className` e em
// `classeDoRotulo`, sempre vale (F15-T03.c).
import { useId, type ReactNode } from 'react';

import { classes } from './classes';
import css from './Field.module.css';

export interface AtributosDoControle {
  readonly id: string;
  readonly 'aria-describedby': string | undefined;
  readonly 'aria-invalid': true | undefined;
  readonly 'aria-required': true | undefined;
}

export interface FieldProps {
  readonly rotulo: ReactNode;
  readonly ajuda?: ReactNode;
  readonly erro?: ReactNode;
  readonly obrigatorio?: boolean;
  /** As classes da tela para o bloco e para o rótulo. */
  readonly className?: string | undefined;
  readonly classeDoRotulo?: string | undefined;
  readonly children: (controle: AtributosDoControle) => ReactNode;
}

export function Field({ rotulo, ajuda, erro, obrigatorio = false, className, classeDoRotulo, children }: FieldProps) {
  const id = useId();
  const idDaAjuda = ajuda ? `${id}-ajuda` : undefined;
  const idDoErro = erro ? `${id}-erro` : undefined;
  const descricao = [idDoErro, idDaAjuda].filter(Boolean).join(' ') || undefined;

  return (
    <div className={className}>
      <label htmlFor={id} className={classes(css.rotulo, classeDoRotulo)}>
        {rotulo}
        {obrigatorio && (
          <span className={css.obrigatorio} aria-hidden="true">
            {' *'}
          </span>
        )}
      </label>
      {children({
        id,
        'aria-describedby': descricao,
        'aria-invalid': erro ? true : undefined,
        'aria-required': obrigatorio || undefined,
      })}
      {erro && (
        <span id={idDoErro} className={css.erro}>
          {erro}
        </span>
      )}
      {ajuda && (
        <span id={idDaAjuda} className={css.ajuda}>
          {ajuda}
        </span>
      )}
    </div>
  );
}
