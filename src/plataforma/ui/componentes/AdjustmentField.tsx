// Ajuste em percentual ou em valor (F5-T02.b): o "% | R$" e o campo do número, como a comissão e o desconto da regra
// de preço e a taxa e o desconto das formas de pagamento. Os dados ficam no formato de hoje (D-82): `tipo` `pct` ou
// `val` e o texto digitado. Em valor, o campo usa a máscara de dinheiro (`CurrencyInput`), salvo com
// `valorSemMascara` (as formas de pagamento de hoje digitam o número puro). Quem usa decide se trocar o tipo limpa o
// valor.
import type { ReactNode } from 'react';

import { classes } from './classes';
import { CurrencyInput } from './CurrencyInput';
import { PercentInput } from './PercentInput';
import { SegmentedControl, type OpcaoSegmentada } from './SegmentedControl';
import css from './AdjustmentField.module.css';

export type TipoDeAjusteV1 = 'pct' | 'val';

export interface AdjustmentFieldProps {
  readonly tipo: TipoDeAjusteV1;
  readonly texto: string;
  readonly aoTrocarTipo: (tipo: TipoDeAjusteV1) => void;
  readonly aoDigitar: (texto: string) => void;
  /** Nome do ajuste ("Comissão", "Taxa"…), para o grupo e o campo. */
  readonly rotulo: string;
  readonly rotulosDosTipos?: Readonly<Record<TipoDeAjusteV1, ReactNode>>;
  readonly variante?: 'bloco' | 'separada';
  readonly corAtiva?: string | undefined;
  readonly valorSemMascara?: boolean;
  readonly placeholder?: Readonly<Partial<Record<TipoDeAjusteV1, string>>>;
  readonly desabilitado?: boolean;
  readonly className?: string | undefined;
  readonly classeDoCampo?: string | undefined;
}

const ROTULOS_PADRAO: Readonly<Record<TipoDeAjusteV1, ReactNode>> = { pct: '%', val: 'R$' };

export function AdjustmentField({
  tipo,
  texto,
  aoTrocarTipo,
  aoDigitar,
  rotulo,
  rotulosDosTipos = ROTULOS_PADRAO,
  variante = 'separada',
  corAtiva,
  valorSemMascara = false,
  placeholder = {},
  desabilitado = false,
  className,
  classeDoCampo,
}: AdjustmentFieldProps) {
  const opcoes: ReadonlyArray<OpcaoSegmentada<TipoDeAjusteV1>> = [
    { valor: 'pct', rotulo: rotulosDosTipos.pct },
    { valor: 'val', rotulo: rotulosDosTipos.val },
  ];
  const comum = {
    texto,
    aoMudar: aoDigitar,
    'aria-label': rotulo,
    disabled: desabilitado,
    placeholder: placeholder[tipo],
    className: classes(css.campo, classeDoCampo),
  };

  return (
    <div className={classes(css.ajuste, className)}>
      <SegmentedControl
        opcoes={opcoes}
        valor={tipo}
        aoMudar={aoTrocarTipo}
        rotulo={rotulo}
        variante={variante}
        corAtiva={corAtiva}
        desabilitado={desabilitado}
      />
      {tipo === 'val' && !valorSemMascara ? (
        <CurrencyInput {...comum} />
      ) : (
        <PercentInput {...comum} maximo={tipo === 'pct' ? 100 : null} />
      )}
    </div>
  );
}
