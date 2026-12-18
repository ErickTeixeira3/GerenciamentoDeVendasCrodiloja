import { describe, expect, it } from 'vitest';
import { compararPorNome, listaComExcluidos, type RegistroDeTela } from './listasDeTela';

describe('listasDeTela', () => {
  it('filtra excluídos mantendo a lista completa em propriedade não enumerável', () => {
    const completa: RegistroDeTela[] = [
      { id: '1', nome: 'Ativo', excluido: false },
      { id: '2', nome: 'Removido', excluido: true },
    ];
    const filtrada = listaComExcluidos(completa);
    expect(filtrada).toEqual([{ id: '1', nome: 'Ativo', excluido: false }]);
    expect((filtrada as unknown as { allWithDeleted: RegistroDeTela[] }).allWithDeleted).toBe(completa);
    expect(Object.keys(filtrada)).toEqual(['0']);
  });

  it('ordena por nome em pt-BR sem diferenciar maiúsculas e acentos', () => {
    const lista: RegistroDeTela[] = [{ nome: 'b' }, { nome: 'Á' }, { nome: 'a' }, {}];
    expect([...lista].sort(compararPorNome).map((x) => x['nome'] ?? '')).toEqual(['', 'Á', 'a', 'b']);
  });
});
