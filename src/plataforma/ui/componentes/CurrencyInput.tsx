// Campo de dinheiro (F5-T02.b) com a máscara de hoje (`mascararCentavosV1`: os dígitos ÷ 100, "R$ 1234,56"; D-81).
// O valor é o texto mascarado, como as telas guardam hoje (D-82); quem grava lê com `lerCampoDeReaisV1`.
import type { InputHTMLAttributes } from 'react';

import { mascararCentavosV1 } from '../../dominio/dinheiroLegado';

type AtributosNativos = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'>;

export interface CurrencyInputProps extends AtributosNativos {
  readonly texto: string;
  readonly aoMudar: (texto: string) => void;
}

export function CurrencyInput({ texto, aoMudar, placeholder = 'R$ 0,00', ...resto }: CurrencyInputProps) {
  return (
    <input
      {...resto}
      type="text"
      inputMode="numeric"
      placeholder={placeholder}
      value={texto}
      onChange={(e) => aoMudar(mascararCentavosV1(e.target.value))}
    />
  );
}
