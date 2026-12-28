// O "N de M" de um cadastro com limite do plano (F14-T03.c; plano §4.6, passos 1 e 5): uma linha por recurso limitado,
// com o aviso quando o limite já foi atingido, e outra quando o aparelho está sem conexão. Sem limite, não mostra nada.
import { t } from '../../i18n/t';
import type { LimiteDoCadastro, LimitesDoCadastro } from './useLimitesDoCadastro';
import css from './UsoDoPlano.module.css';

function textoDoLimite({ recurso, limite, uso, cabe }: LimiteDoCadastro): string {
  const nome = t(`plano.uso.nome.${recurso}`);
  if (uso === null) return t('plano.uso.semUso', { limite, nome });
  return t(cabe ? 'plano.uso.dentro' : 'plano.uso.cheio', { uso, limite, nome });
}

export function UsoDoPlano({ limites: { limites, semConexao } }: { readonly limites: LimitesDoCadastro }) {
  if (limites.length === 0) return null;
  return (
    <div className={css.uso}>
      {limites.map((l) => (
        <p key={l.recurso} className={l.cabe ? css.linha : `${css.linha} ${css.cheio}`}>
          {textoDoLimite(l)}
        </p>
      ))}
      {semConexao && (
        <p role="alert" className={`${css.linha} ${css.cheio}`}>
          {t('plano.uso.semConexao')}
        </p>
      )}
    </div>
  );
}
