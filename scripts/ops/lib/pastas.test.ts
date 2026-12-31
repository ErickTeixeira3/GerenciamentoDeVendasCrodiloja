// Pastas de dados fora do repositório e do OneDrive (F0-T03, R-0014; AGENTS.md regra 4).
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { apagarPastaTemporaria, pastaTemporaria } from '../../../tests/suporte/pastaTemporaria';
import { criarPastaNova, exigirPastaSegura, pastaLivre, RAIZ_DO_REPOSITORIO } from './pastas.mjs';

describe('exigirPastaSegura', () => {
  it('recusa uma pasta dentro do repositório', () => {
    expect(() => exigirPastaSegura(path.join(RAIZ_DO_REPOSITORIO, 'backups'))).toThrow(
      'Pasta recusada: fica dentro do repositório',
    );
  });

  it('recusa uma pasta sincronizada pelo OneDrive', () => {
    expect(() => exigirPastaSegura(path.resolve('/usuarios/x/OneDrive - Empresa/backups'))).toThrow(
      'Pasta recusada: fica dentro do OneDrive',
    );
  });

  it('aceita uma pasta fora dos dois e devolve o caminho absoluto', () => {
    const pasta = path.resolve('/dados/crodiloja-backups');
    expect(exigirPastaSegura(pasta)).toBe(pasta);
  });
});

describe('criarPastaNova', () => {
  let temporaria = '';
  afterEach(() => apagarPastaTemporaria(temporaria));

  it('cria a pasta e nunca sobrescreve uma que já existe', () => {
    temporaria = pastaTemporaria();
    const pasta = path.join(temporaria, 'backup-1');
    expect(criarPastaNova(pasta)).toBe(pasta);
    expect(() => criarPastaNova(pasta)).toThrow('A pasta já existe e não será sobrescrita');
  });

  it('[AF-73] pastaLivre: a pasta pedida, ou a próxima com número quando ela já existe', () => {
    temporaria = pastaTemporaria();
    const pasta = path.join(temporaria, '2026-12-31-pre-deploy-abc1234');
    expect(pastaLivre(pasta)).toBe(pasta);
    criarPastaNova(pasta);
    expect(pastaLivre(pasta)).toBe(`${pasta}-2`);
    criarPastaNova(`${pasta}-2`);
    expect(pastaLivre(pasta)).toBe(`${pasta}-3`);
  });
});
