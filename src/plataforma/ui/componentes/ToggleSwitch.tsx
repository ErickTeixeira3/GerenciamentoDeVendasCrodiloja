// Chave liga e desliga (F5-T02.b; a de "Ativar/Inativar produto" de hoje). É um botão com `role="switch"`: o nome
// vem de `rotulo` (também a dica) e o estado, de `aria-checked`.
import { classes } from './classes';
import css from './ToggleSwitch.module.css';

export interface ToggleSwitchProps {
  readonly ligado: boolean;
  readonly aoMudar: (ligado: boolean) => void;
  readonly rotulo: string;
  readonly desabilitado?: boolean;
  readonly className?: string | undefined;
}

export function ToggleSwitch({ ligado, aoMudar, rotulo, desabilitado = false, className }: ToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      title={rotulo}
      aria-label={rotulo}
      disabled={desabilitado}
      onClick={() => aoMudar(!ligado)}
      className={classes(css.chave, className)}
    >
      <span className={classes(css.trilho, ligado && css.ligado)}>
        <span className={css.botao} />
      </span>
    </button>
  );
}
