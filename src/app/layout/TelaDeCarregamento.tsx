// A tela de carregamento (antes dentro de `App.tsx`; separada na F4-T06.a para o gate também usá-la), sem mudança
// visível: o logo e "Carregando Crodiloja...". CSS Modules desde a F5-T02.d.
import { MARCA } from '@plataforma/config/marca';
import { t } from '@plataforma/i18n/t';

import css from './TelaDeCarregamento.module.css';

export function TelaDeCarregamento() {
  return (
    <div className={css.tela}>
      <div className={css.centro}>
        <div className={css.logo}>
          <img src={MARCA.logo} alt={MARCA.nome} className={`crodiloja-logo ${css.imagem}`} />
        </div>
        <div className={css.texto}>{t('shell.carregando', { sistema: MARCA.nome })}</div>
      </div>
    </div>
  );
}
