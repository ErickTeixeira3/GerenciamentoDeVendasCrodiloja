import { describe, expect, it } from 'vitest';

import { extrairMensagemEPilha, hashFnv1a, idDoErroDoApp, prepararErroDoApp, sanitizarContexto } from './errosApp';

describe('plataforma/dominio/errosApp (F8-T08)', () => {
  it('gera hash FNV-1a determinístico em 8 hex', () => {
    const h1 = hashFnv1a('erro-a');
    const h2 = hashFnv1a('erro-a');
    const h3 = hashFnv1a('erro-b');
    expect(h1).toMatch(/^[0-9a-f]{8}$/);
    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
  });

  it('extrai mensagem e pilha de Error, Error sem mensagem/pilha, string, null e objeto', () => {
    const e1 = new Error('Falha no render');
    expect(extrairMensagemEPilha(e1).mensagem).toBe('Falha no render');
    expect(extrairMensagemEPilha(e1).pilha).toContain('Falha no render');

    const e2 = new Error('');
    e2.name = '';
    delete e2.stack;
    expect(extrairMensagemEPilha(e2)).toEqual({ mensagem: 'Erro desconhecido', pilha: '' });

    const e3 = new Error('');
    e3.name = 'TypeError';
    expect(extrairMensagemEPilha(e3).mensagem).toBe('TypeError');

    expect(extrairMensagemEPilha('texto direto')).toEqual({ mensagem: 'texto direto', pilha: '' });
    expect(extrairMensagemEPilha(null)).toEqual({ mensagem: 'Erro desconhecido', pilha: '' });
    expect(extrairMensagemEPilha(undefined)).toEqual({ mensagem: 'Erro desconhecido', pilha: '' });
    expect(extrairMensagemEPilha(404)).toEqual({ mensagem: '404', pilha: '' });
  });

  it('sanitiza contexto mantendo apenas primitivos finitos', () => {
    expect(sanitizarContexto(undefined)).toEqual({});
    expect(
      sanitizarContexto({
        s: 'a'.repeat(600),
        n: 42,
        inf: Number.POSITIVE_INFINITY,
        b: true,
        nulo: null,
        obj: { ignora: 1 },
      }),
    ).toEqual({
      s: 'a'.repeat(500),
      n: 42,
      b: true,
      nulo: null,
    });
  });

  it('monta id determinístico {uid}-{AAAA-MM-DD}-{hash} e trunca campos no limite do esquema', () => {
    const agora = new Date('2026-12-17T15:00:00Z');
    const err = new Error('x'.repeat(2500));
    err.stack = `Error: x\n    at Comp (App.tsx:10:1)\n${'y'.repeat(9000)}`;

    const a = prepararErroDoApp({
      uid: 'u1',
      agora,
      appVersao: 'v'.repeat(100),
      rota: `/${'r'.repeat(600)}`,
      erro: err,
      empresaId: 'crodiloja',
      lojaId: 'principal',
      contexto: { secao: 'PDV' },
    });
    const b = prepararErroDoApp({
      uid: 'u1',
      agora,
      appVersao: '1.0',
      rota: `/${'r'.repeat(600)}`,
      erro: err,
    });

    expect(a.id).toMatch(/^u1-2026-12-17-[0-9a-f]{8}$/);
    expect(a.id).toBe(b.id);
    expect(a.dados.rota.length).toBe(500);
    expect(a.dados.mensagem.length).toBe(2000);
    expect(a.dados.pilha.length).toBe(8192);
    expect(a.dados.appVersao.length).toBe(80);
    expect(a.dados.empresaId).toBe('crodiloja');
    expect(b.dados.empresaId).toBeNull();
    expect(b.dados.lojaId).toBeNull();
    expect(idDoErroDoApp('u1', '2026-12-17', '/pdv', 'm', '')).toMatch(/^u1-2026-12-17-[0-9a-f]{8}$/);
  });
});
