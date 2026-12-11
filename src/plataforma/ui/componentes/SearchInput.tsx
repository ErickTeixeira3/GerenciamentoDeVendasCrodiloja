// Campo de busca (F5-T02.b): a lupa à esquerda e o X para limpar, que só aparece com texto. Variantes das telas de
// hoje: médio (40 px; PDV, produtos e estoque) ou pequeno (38 px; categorias, coleções e reposição), com o fundo da
// superfície elevada ou da superfície, e em pílula (PDV).
import type { InputHTMLAttributes } from 'react';
import { Search, X } from 'lucide-react';

import { t } from '../../i18n/t';
import { classes } from './classes';
import css from './SearchInput.module.css';

type AtributosNativos = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type' | 'size'>;

export interface SearchInputProps extends AtributosNativos {
  readonly valor: string;
  readonly aoMudar: (valor: string) => void;
  /** Nome para o leitor de tela; o padrão é o `placeholder`. */
  readonly rotulo?: string | undefined;
  readonly tamanho?: 'pequeno' | 'medio';
  readonly fundo?: 'elevado' | 'superficie';
  readonly pilula?: boolean;
  readonly classeDoCampo?: string | undefined;
}

export function SearchInput({
  valor,
  aoMudar,
  rotulo,
  tamanho = 'medio',
  fundo = 'elevado',
  pilula = false,
  className,
  classeDoCampo,
  placeholder,
  ...resto
}: SearchInputProps) {
  const pequeno = tamanho === 'pequeno';
  return (
    <div className={classes(css.busca, className)}>
      <Search size={pequeno ? 16 : 18} className={css.lupa} aria-hidden="true" />
      <input
        {...resto}
        type="text"
        value={valor}
        placeholder={placeholder}
        aria-label={rotulo ?? placeholder}
        onChange={(e) => aoMudar(e.target.value)}
        className={classes(
          css.campo,
          css[tamanho],
          css[fundo],
          pilula && css.pilula,
          valor && css.comTexto,
          classeDoCampo,
        )}
      />
      {valor && (
        <button type="button" className={css.limpar} title={t('comum.busca.limpar')} onClick={() => aoMudar('')}>
          <X size={pequeno ? 15 : 16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
