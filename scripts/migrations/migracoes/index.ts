// As migrações da raiz para `Empresas/{empresaId}/…` (F6-T04; plano §6.3), na ordem da janela (§6.4), mais a M015
// (arquivo da raiz como somente leitura, F10-T01), executável explicitamente via `--migracoes M015`.
import type { Migracao } from '../lib/comuns';
import { M001, M002 } from './m001m002';
import { M003, M004, M005 } from './m003a005';
import { M006, M007 } from './m006m007';
import { M008 } from './m008';
import { M009, M010, M011 } from './m009a011';
import { M012 } from './m012';
import { M013, M014 } from './m013m014';
import { M015 } from './m015';
import { criarM016 } from './m016';

const ATE_A_M014: readonly Migracao[] = [
  M001,
  M002,
  M003,
  M004,
  M005,
  M006,
  M007,
  M008,
  M009,
  M010,
  M011,
  M012,
  M013,
  M014,
];

export const MIGRACOES: readonly Migracao[] = [...ATE_A_M014, criarM016(() => ATE_A_M014)];
export const TODAS_AS_MIGRACOES: readonly Migracao[] = [...MIGRACOES, M015];

export function migracaoPorId(id: string): Migracao {
  const m = TODAS_AS_MIGRACOES.find((x) => x.id === id.toUpperCase());
  if (!m)
    throw new Error(`Migração desconhecida: ${id}. Conhecidas: ${TODAS_AS_MIGRACOES.map((x) => x.id).join(', ')}.`);
  return m;
}
