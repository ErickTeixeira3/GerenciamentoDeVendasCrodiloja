import { describe, expect, it } from 'vitest';
import { conferirContrato, criarRegistro, entradasDisponiveis } from './registro';

describe('criarRegistro', () => {
  it('registra, obtém e lista na ordem de registro', () => {
    const r = criarRegistro<number>('teste').registrar('b', 2).registrar('a', 1);
    expect(r.nome).toBe('teste');
    expect(r.obter('a')).toBe(1);
    expect(r.obter('x')).toBeUndefined();
    expect(r.exigir('b')).toBe(2);
    expect(r.tem('a')).toBe(true);
    expect(r.chaves()).toEqual(['b', 'a']);
    expect(r.entradas()).toEqual([
      ['b', 2],
      ['a', 1],
    ]);
  });

  it('recusa chave repetida, chave vazia, chave ausente e registro congelado', () => {
    const r = criarRegistro<string>('formas').registrar('pix', 'Pix');
    expect(() => r.registrar('pix', 'outro')).toThrow('chave repetida "pix"');
    expect(() => r.registrar('', 'x')).toThrow('chave vazia');
    expect(() => r.exigir('fiado')).toThrow('formas: "fiado" não registrado');
    expect(r.congelado).toBe(false);
    r.congelar();
    expect(r.congelado).toBe(true);
    expect(() => r.registrar('fiado', 'Fiado')).toThrow('congelado');
  });

  it('filtra as entradas pelo recurso do plano', () => {
    const r = criarRegistro<{ requerRecurso?: string }>('x')
      .registrar('livre', {})
      .registrar('pago', { requerRecurso: 'variacoes' });
    expect(entradasDisponiveis(r, () => false).map(([c]) => c)).toEqual(['livre']);
    expect(entradasDisponiveis(r, (rec) => rec === 'variacoes').map(([c]) => c)).toEqual(['livre', 'pago']);
  });

  it('kit de contrato: devolve as violações de cada entrada', () => {
    const r = criarRegistro<number>('n').registrar('um', 1).registrar('menos', -1);
    const positivo = (_: string, n: number) => (n > 0 ? null : 'precisa ser positivo');
    expect(conferirContrato(r, [positivo])).toEqual(['menos: precisa ser positivo']);
  });
});
