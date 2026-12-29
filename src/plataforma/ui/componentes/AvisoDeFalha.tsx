// A leitura que falhou, com o motivo e "Tentar de novo" (F14-T05, AF-51): no lugar da lista vazia, que fazia a falha
// parecer "não há nada".
import { t } from '../../i18n/t';
import css from './AvisoDeFalha.module.css';

export interface AvisoDeFalhaProps {
  /** O texto já com o motivo (por exemplo, "Não foi possível carregar a equipe: Falha de conexão…"). */
  readonly texto: string;
  readonly aoTentarDeNovo: () => void;
}

export function AvisoDeFalha({ texto, aoTentarDeNovo }: AvisoDeFalhaProps) {
  return (
    <div role="alert" className={css.falha}>
      <span>{texto}</span>
      <button type="button" className={css.tentarDeNovo} onClick={aoTentarDeNovo}>
        {t('comum.tentarDeNovo')}
      </button>
    </div>
  );
}
