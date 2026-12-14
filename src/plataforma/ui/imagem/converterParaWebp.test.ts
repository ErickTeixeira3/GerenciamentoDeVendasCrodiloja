import { describe, expect, it } from 'vitest';

import { converterParaWebp, tamanhoLegivel } from './converterParaWebp';

describe('foto em WebP (F5-T05)', () => {
  it('o tamanho como hoje: KB até 1 MB, depois MB', () => {
    expect(tamanhoLegivel(1536)).toBe('1.5 KB');
    expect(tamanhoLegivel(2 * 1024 * 1024)).toBe('2.00 MB');
  });

  it('recusa o que não é imagem', async () => {
    await expect(converterParaWebp(new File(['x'], 'nota.txt', { type: 'text/plain' }))).rejects.toThrow(
      'Arquivo inválido.',
    );
  });
});
