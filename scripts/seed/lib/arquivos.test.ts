// Arquivos da semente (F0-T06): manifesto, integridade e pastas seguras.
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { apagarPastaTemporaria, pastaTemporaria } from '../../../tests/suporte/pastaTemporaria';
import { RAIZ_DO_REPOSITORIO } from '../../ops/lib/pastas.mjs';
import { abrirSemente, gravarSemente, pastaDosDados, sementePadrao } from './arquivos.mjs';

const semente = {
  contas: [{ uid: 'u1', email: 'usuario1@teste.local', desabilitada: false }],
  documentos: [{ caminho: 'Produtos/p1', fields: {} }],
  contagens: { Produtos: 1 },
};

describe('gravarSemente e abrirSemente', () => {
  let temporaria = '';
  afterEach(() => apagarPastaTemporaria(temporaria));

  it('grava com manifesto, lê de volta e nunca sobrescreve', () => {
    temporaria = pastaTemporaria();
    const pasta = path.join(temporaria, 'teste');
    const manifesto = gravarSemente(pasta, semente, { tipo: 'teste' });
    expect(manifesto).toMatchObject({ tipo: 'teste', documentos: 1, contas: 1, contagens: { Produtos: 1 } });
    expect(abrirSemente(pasta)).toMatchObject({ documentos: semente.documentos, contas: semente.contas });
    expect(() => gravarSemente(pasta, semente, {})).toThrow('não será sobrescrita');
  });

  it('recusa semente alterada ou sem manifesto', () => {
    temporaria = pastaTemporaria();
    const pasta = path.join(temporaria, 'teste');
    gravarSemente(pasta, semente, {});
    fs.appendFileSync(path.join(pasta, 'auth.json'), ' ');
    expect(() => abrirSemente(pasta)).toThrow('auth.json não confere com o manifesto');
    expect(() => abrirSemente(temporaria)).toThrow('sem manifesto.json');
  });
});

describe('pastas da semente', () => {
  it('ficam fora do repositório e do OneDrive', () => {
    expect(() => pastaDosDados({ CRODILOJA_DADOS: path.join(RAIZ_DO_REPOSITORIO, 'dados') })).toThrow(
      'dentro do repositório',
    );
    expect(() => sementePadrao({ CRODILOJA_SEMENTE: '/x/OneDrive/seed' })).toThrow('dentro do OneDrive');
    expect(sementePadrao({ CRODILOJA_DADOS: path.resolve('/dados') })).toBe(path.resolve('/dados/seed/teste'));
  });
});
