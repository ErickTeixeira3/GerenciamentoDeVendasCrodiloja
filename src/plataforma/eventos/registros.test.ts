import { describe, expect, it, vi } from 'vitest';

import { definirEvento } from '../dominio/eventos';
import {
  assinantesSemEvento,
  chaveDoEvento,
  criarRegistroDeAssinantes,
  criarRegistroDeEventos,
  publicarEventos,
} from './registros';

const evento = (tipo: string, versao = 1, dono = 'teste') =>
  definirEvento<string, Record<string, never>>({ tipo, versao, dono, auditoriaV1: () => ({ acao: tipo }) });

describe('registro de eventos', () => {
  it('registra pela chave Tipo@versao; versões do mesmo tipo convivem', () => {
    const registro = criarRegistroDeEventos([evento('VendaRegistrada'), evento('VendaRegistrada', 2)]);
    expect(registro.chaves()).toEqual(['VendaRegistrada@1', 'VendaRegistrada@2']);
    expect(chaveDoEvento('X', 3)).toBe('X@3');
  });

  it('recusa tipo fora do PascalCase, versão inválida, dono vazio e repetição', () => {
    expect(() => criarRegistroDeEventos([evento('venda registrada')])).toThrow('PascalCase');
    expect(() => criarRegistroDeEventos([evento('Venda', 0)])).toThrow('inteiro a partir de 1');
    expect(() => criarRegistroDeEventos([evento('Venda', 1.5)])).toThrow('inteiro a partir de 1');
    expect(() => criarRegistroDeEventos([evento('Venda', 1, '')])).toThrow('falta o módulo dono');
    expect(() => criarRegistroDeEventos([evento('Venda'), evento('Venda')])).toThrow('chave repetida');
  });
});

describe('assinantes de eventos', () => {
  it('aponta o assinante que espera um tipo que não existe', () => {
    const eventos = criarRegistroDeEventos([evento('VendaRegistrada')]);
    const assinantes = criarRegistroDeAssinantes()
      .registrar('ok', { tipos: ['VendaRegistrada'], reagir: () => undefined })
      .registrar('errado', { tipos: ['VendaRegistrada', 'VendaSumiu'], reagir: () => undefined });
    expect(assinantesSemEvento(assinantes, eventos)).toEqual(['errado: VendaSumiu']);
  });

  it('entrega cada evento só a quem o assina; a falha de um não impede os outros', () => {
    const recebidos: string[] = [];
    const aoFalhar = vi.fn<(erro: unknown, assinante: string) => void>();
    const assinantes = criarRegistroDeAssinantes()
      .registrar('quebra', {
        tipos: ['A'],
        reagir: () => {
          throw new Error('falhou');
        },
      })
      .registrar('anota', { tipos: ['A', 'B'], reagir: (e) => recebidos.push(`${e.tipo}:${e.agregadoId}`) })
      .registrar('outro', { tipos: ['C'], reagir: (e) => recebidos.push(`outro:${e.tipo}`) });
    publicarEventos(assinantes, [evento('A').criar('1', {}), evento('B').criar('2', {})], aoFalhar);
    expect(recebidos).toEqual(['A:1', 'B:2']);
    expect(aoFalhar).toHaveBeenCalledOnce();
    expect(aoFalhar.mock.calls[0]?.[1]).toBe('quebra');
  });
});
