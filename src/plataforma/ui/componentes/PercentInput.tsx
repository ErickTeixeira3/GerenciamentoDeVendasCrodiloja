// Campo de percentual (F5-T02.b), como os de hoje: número de 0 a `maximo` (padrão 100; `null`, sem limite), com casas
// decimais. O valor é o texto digitado (D-82); quem grava converte.
import type { InputHTMLAttributes } from 'react';

type AtributosNativos = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type' | 'min' | 'max'>;

export interface PercentInputProps extends AtributosNativos {
  readonly texto: string;
  readonly aoMudar: (texto: string) => void;
  readonly maximo?: number | null;
}

export function PercentInput({ texto, aoMudar, maximo = 100, step = 'any', ...resto }: PercentInputProps) {
  return (
    <input
      {...resto}
      type="number"
      inputMode="decimal"
      min={0}
      max={maximo ?? undefined}
      step={step}
      value={texto}
      onChange={(e) => aoMudar(e.target.value)}
    />
  );
}
