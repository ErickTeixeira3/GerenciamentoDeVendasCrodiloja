// Situação da empresa e da loja (F6-T02.b; D-59, D-83).
import { describe, expect, it } from 'vitest';

import { acessoPelaSituacao, type SituacaoDaEmpresa } from './situacao';

const AGORA = new Date('2026-12-15T12:00:00Z');
const empresa = (situacao: string, extras: Partial<SituacaoDaEmpresa> = {}): SituacaoDaEmpresa => ({
  situacao,
  testeAte: null,
  situacaoLojas: { principal: 'ativa', velha: 'encerrada', nova: 'reformando' },
  ...extras,
});

describe('acessoPelaSituacao', () => {
  it('ativa: uso normal', () => {
    expect(acessoPelaSituacao(empresa('ativa'), 'principal', false, AGORA)).toEqual({
      entra: true,
      soLeitura: false,
      avisos: [],
    });
  });

  it('em teste: uso normal; depois do prazo, só o aviso, sem bloquear nada (D-83)', () => {
    const noPrazo = empresa('em_teste', { testeAte: new Date('2026-12-20T00:00:00Z') });
    const vencida = empresa('em_teste', { testeAte: new Date('2026-12-01T00:00:00Z') });
    expect(acessoPelaSituacao(noPrazo, 'principal', false, AGORA)).toEqual({
      entra: true,
      soLeitura: false,
      avisos: [],
    });
    expect(acessoPelaSituacao(empresa('em_teste'), 'principal', false, AGORA)).toMatchObject({ avisos: [] });
    expect(acessoPelaSituacao(vencida, 'principal', false, AGORA)).toEqual({
      entra: true,
      soLeitura: false,
      avisos: ['empresa.testeVencido'],
    });
  });

  it('suspensa: só leitura; encerrada: só o admin entra', () => {
    expect(acessoPelaSituacao(empresa('suspensa'), 'principal', false, AGORA)).toEqual({
      entra: true,
      soLeitura: true,
      avisos: ['empresa.suspensa'],
    });
    expect(acessoPelaSituacao(empresa('encerrada'), 'principal', false, AGORA)).toEqual({
      entra: false,
      motivo: 'empresa.encerrada',
    });
    expect(acessoPelaSituacao(empresa('encerrada'), 'principal', true, AGORA)).toEqual({
      entra: true,
      soLeitura: false,
      avisos: [],
    });
  });

  it('loja encerrada ou com situação desconhecida: só leitura; o admin continua gravando', () => {
    expect(acessoPelaSituacao(empresa('ativa'), 'velha', false, AGORA)).toEqual({
      entra: true,
      soLeitura: true,
      avisos: ['loja.encerrada'],
    });
    expect(acessoPelaSituacao(empresa('ativa'), 'nova', false, AGORA)).toMatchObject({
      soLeitura: true,
      avisos: ['loja.situacaoDesconhecida'],
    });
    expect(acessoPelaSituacao(empresa('ativa'), 'velha', true, AGORA)).toMatchObject({ soLeitura: false });
  });

  it('situação da empresa que este app não conhece (enum aberto): só leitura, com aviso', () => {
    expect(acessoPelaSituacao(empresa('migrando'), 'principal', false, AGORA)).toEqual({
      entra: true,
      soLeitura: true,
      avisos: ['empresa.situacaoDesconhecida'],
    });
  });
});
