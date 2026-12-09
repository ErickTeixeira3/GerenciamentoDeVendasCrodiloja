// Tradução dos códigos do Firebase (F3-T01; plano §4.4). Os erros são simulados: só o `code` importa.
import { describe, expect, it } from 'vitest';
import { erroApp } from '../../dominio/erros';
import { erroDoFirebase } from './erros';

const erroFirebase = (code: string) => Object.assign(new Error(`Firebase: ${code}`), { code });

describe('erroDoFirebase', () => {
  it.each([
    ['permission-denied', 'acesso.negado'],
    ['unauthenticated', 'sessao.expirada'],
    ['aborted', 'concorrencia.conflito'],
    ['failed-precondition', 'concorrencia.conflito'],
    ['unavailable', 'rede.indisponivel'],
    ['deadline-exceeded', 'rede.indisponivel'],
    ['resource-exhausted', 'cota.esgotada'],
    ['not-found', 'documento.inexistente'],
    ['invalid-argument', 'dados.invalidos'],
    ['auth/invalid-credential', 'login.credenciaisInvalidas'],
    ['auth/wrong-password', 'login.credenciaisInvalidas'],
    ['auth/user-not-found', 'login.credenciaisInvalidas'],
    ['auth/invalid-email', 'login.emailInvalido'],
    ['auth/user-disabled', 'login.contaDesativada'],
    ['auth/too-many-requests', 'login.muitasTentativas'],
    ['auth/network-request-failed', 'rede.indisponivel'],
  ])('%s → %s, guardando a causa', (code, codigo) => {
    const causa = erroFirebase(code);
    expect(erroDoFirebase(causa)).toEqual({ codigo, causa });
  });

  it('código desconhecido vira erro.inesperado, com o código original nos detalhes', () => {
    const causa = erroFirebase('internal');
    expect(erroDoFirebase(causa)).toEqual({
      codigo: 'erro.inesperado',
      causa,
      detalhes: { codigoFirebase: 'internal' },
    });
  });

  it('erro sem código e valor que não é erro viram erro.inesperado', () => {
    const causa = new Error('Venda não encontrada.');
    expect(erroDoFirebase(causa)).toEqual({ codigo: 'erro.inesperado', causa });
    expect(erroDoFirebase({ code: 42 })).toEqual({ codigo: 'erro.inesperado', causa: { code: 42 } });
    expect(erroDoFirebase('texto')).toEqual({ codigo: 'erro.inesperado', causa: 'texto' });
  });

  it('um ErroApp passa como está', () => {
    const erro = erroApp('venda.cancelada');
    expect(erroDoFirebase(erro)).toBe(erro);
  });
});
