// Mensagens das telas antigas (F3-T01): código do Firebase conhecido vira texto em português; o resto mostra a
// mensagem original, como antes.
import { describe, expect, it } from 'vitest';
import { erroApp } from '../plataforma/dominio/erros';
import { mensagemDoErro, TEXTOS_DOS_ERROS, textoDoErro } from '../plataforma/i18n/erros';
import { mensagemParaTela } from './erros';

const erroFirebase = (code: string) => Object.assign(new Error(`Firebase: ${code}`), { code });

describe('mensagemParaTela', () => {
  it('traduz os códigos conhecidos do Firebase', () => {
    expect(mensagemParaTela(erroFirebase('permission-denied'))).toBe(TEXTOS_DOS_ERROS['acesso.negado']);
    expect(mensagemParaTela(erroFirebase('unavailable'))).toBe('Falha de conexão. Verifique sua internet.');
  });

  it('mantém a mensagem original de código desconhecido e de erro escrito pelo app', () => {
    expect(mensagemParaTela(erroFirebase('internal'))).toBe('Firebase: internal');
    expect(mensagemParaTela(new Error('Esta venda já foi cancelada.'))).toBe('Esta venda já foi cancelada.');
    expect(mensagemParaTela('falhou')).toBe('falhou');
  });
});

describe('mensagemDoErro', () => {
  it('ErroApp: texto do código; sem texto, a mensagem da causa ou o próprio código', () => {
    expect(mensagemDoErro(erroApp('cota.esgotada'))).toBe(TEXTOS_DOS_ERROS['cota.esgotada']);
    expect(mensagemDoErro(erroApp('x.y', { causa: new Error('original') }))).toBe('original');
    expect(mensagemDoErro(erroApp('x.y'))).toBe('x.y');
  });

  it('todo texto existe e é não vazio', () => {
    for (const codigo of Object.keys(TEXTOS_DOS_ERROS)) expect(textoDoErro(codigo)).toBeTruthy();
    expect(textoDoErro('nao.existe')).toBeUndefined();
  });
});
