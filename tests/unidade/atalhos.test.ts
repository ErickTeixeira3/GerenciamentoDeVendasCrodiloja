// Os atalhos de importação (plano §4.4) vêm só do tsconfig.json e valem no tsc, no Vitest e no Vite (F0-T09).
import { describe, expect, it } from 'vitest';
import * as peloAtalho from '@plataforma/config/ambiente';
import * as peloCaminho from '../../src/plataforma/config/ambiente';

describe('atalhos de importação', () => {
  it('@plataforma aponta para src/plataforma: é o mesmo módulo', () => {
    expect(peloAtalho.lerAmbiente).toBe(peloCaminho.lerAmbiente);
  });
});
