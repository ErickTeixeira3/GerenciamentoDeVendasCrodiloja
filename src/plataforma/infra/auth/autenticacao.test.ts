// Porta do Auth (F3-T05): o adaptador do Firebase, com o SDK simulado, e o adaptador em memória dos testes. E as
// mensagens do login (SHELL-24), que continuam as de hoje.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Auth } from 'firebase/auth';
import { erroApp } from '../../dominio/erros';
import { mensagemDoLogin } from '../../i18n/erros';
import { erroDoFirebase } from '../firebase/erros';
import { criarAutenticacaoFirebase } from './firebase';
import { criarAutenticacaoEmMemoria } from './memoria';

type FuncaoDoSdk = (...args: unknown[]) => unknown;
const sdk = vi.hoisted(() => ({
  onAuthStateChanged: vi.fn<FuncaoDoSdk>(),
  signInWithEmailAndPassword: vi.fn<FuncaoDoSdk>(),
  signOut: vi.fn<FuncaoDoSdk>(),
  sendPasswordResetEmail: vi.fn<FuncaoDoSdk>(),
  createUserWithEmailAndPassword: vi.fn<FuncaoDoSdk>(),
}));
vi.mock('firebase/auth', () => sdk);

const erroFirebase = (code: string) => Object.assign(new Error(`Firebase: Error (${code}).`), { code });
const USUARIO = { uid: 'u1', email: 'u1@teste.local', outroCampo: true };

describe('criarAutenticacaoFirebase', () => {
  beforeEach(() => vi.resetAllMocks());

  it('conta atual: só uid e e-mail, ou null', () => {
    const auth = { currentUser: null } as unknown as Auth;
    const autenticacao = criarAutenticacaoFirebase(auth);
    expect(autenticacao.contaAtual()).toBeNull();
    Object.assign(auth, { currentUser: USUARIO });
    expect(autenticacao.contaAtual()).toEqual({ uid: 'u1', email: 'u1@teste.local' });
  });

  it('observa a conta pelo onAuthStateChanged e devolve o cancelamento dele', () => {
    const cancelar = vi.fn<() => void>();
    sdk.onAuthStateChanged.mockReturnValue(cancelar);
    const auth = {} as Auth;
    const avisos: unknown[] = [];
    const parar = criarAutenticacaoFirebase(auth).observarConta((c) => avisos.push(c));
    const aoMudar = sdk.onAuthStateChanged.mock.calls[0]?.[1] as (u: unknown) => void;
    aoMudar(USUARIO);
    aoMudar(null);
    expect(avisos).toEqual([{ uid: 'u1', email: 'u1@teste.local' }, null]);
    expect(sdk.onAuthStateChanged.mock.calls[0]?.[0]).toBe(auth);
    expect(parar).toBe(cancelar);
  });

  it('entrar: devolve a conta; o erro do Firebase vira ErroApp', async () => {
    const auth = {} as Auth;
    sdk.signInWithEmailAndPassword.mockResolvedValueOnce({ user: USUARIO });
    expect(await criarAutenticacaoFirebase(auth).entrar('u1@teste.local', 'x')).toEqual({
      ok: true,
      valor: { uid: 'u1', email: 'u1@teste.local' },
    });
    expect(sdk.signInWithEmailAndPassword).toHaveBeenCalledWith(auth, 'u1@teste.local', 'x');
    sdk.signInWithEmailAndPassword.mockRejectedValueOnce(erroFirebase('auth/invalid-credential'));
    const r = await criarAutenticacaoFirebase(auth).entrar('u1@teste.local', 'errada');
    expect(r.ok ? null : r.erro.codigo).toBe('login.credenciaisInvalidas');
  });

  it('sair: sucesso, ou o erro do Firebase como ErroApp', async () => {
    const auth = {} as Auth;
    sdk.signOut.mockResolvedValueOnce(undefined);
    expect(await criarAutenticacaoFirebase(auth).sair()).toEqual({ ok: true, valor: undefined });
    expect(sdk.signOut).toHaveBeenCalledWith(auth);
    sdk.signOut.mockRejectedValueOnce(erroFirebase('auth/network-request-failed'));
    const r = await criarAutenticacaoFirebase(auth).sair();
    expect(r.ok ? null : r.erro.codigo).toBe('rede.indisponivel');
  });

  it('ehAdminPlataforma: lê a claim admin do token do usuário atual', async () => {
    const auth = { currentUser: null } as unknown as Auth;
    const autenticacao = criarAutenticacaoFirebase(auth);
    expect(await autenticacao.ehAdminPlataforma()).toBe(false);

    Object.assign(auth, {
      currentUser: { ...USUARIO, getIdTokenResult: async () => ({ claims: { plataformaAdmin: true } }) },
    });
    expect(await autenticacao.ehAdminPlataforma()).toBe(true);

    Object.assign(auth, {
      currentUser: {
        ...USUARIO,
        getIdTokenResult: async () => {
          throw new Error('offline');
        },
      },
    });
    // F14-T05 (AF-51): só a falta de rede vira "não é admin"; outra falha volta com o motivo.
    await expect(autenticacao.ehAdminPlataforma()).rejects.toMatchObject({ codigo: 'erro.inesperado' });
    Object.assign(auth, {
      currentUser: {
        ...USUARIO,
        getIdTokenResult: async () => {
          throw erroFirebase('auth/network-request-failed');
        },
      },
    });
    expect(await autenticacao.ehAdminPlataforma()).toBe(false);
    Object.assign(auth, {
      currentUser: {
        ...USUARIO,
        getIdTokenResult: async () => {
          throw erroFirebase('auth/user-token-expired');
        },
      },
    });
    await expect(autenticacao.ehAdminPlataforma()).rejects.toEqual(
      erroDoFirebase(erroFirebase('auth/user-token-expired')),
    );
  });

  it('enviarRedefinicaoDeSenha e criarConta delegam ao SDK e traduzem erros (F8-T11)', async () => {
    const auth = {} as Auth;
    const autenticacao = criarAutenticacaoFirebase(auth);
    sdk.sendPasswordResetEmail.mockResolvedValueOnce(undefined);
    expect(await autenticacao.enviarRedefinicaoDeSenha?.('u1@teste.local')).toEqual({ ok: true, valor: undefined });
    sdk.sendPasswordResetEmail.mockRejectedValueOnce(erroFirebase('auth/invalid-email'));
    const falhaReset = await autenticacao.enviarRedefinicaoDeSenha?.('x');
    expect(falhaReset && !falhaReset.ok ? falhaReset.erro.codigo : null).toBe('login.emailInvalido');

    sdk.createUserWithEmailAndPassword.mockResolvedValueOnce({ user: USUARIO });
    expect(await autenticacao.criarConta?.('u1@teste.local', 'Senha123')).toEqual({
      ok: true,
      valor: { uid: 'u1', email: 'u1@teste.local' },
    });
    sdk.createUserWithEmailAndPassword.mockRejectedValueOnce(erroFirebase('auth/email-already-in-use'));
    const falhaCriar = await autenticacao.criarConta?.('u1@teste.local', 'Senha123');
    expect(falhaCriar && !falhaCriar.ok ? falhaCriar.erro.codigo : null).toBe('login.emailEmUso');
  });
});

describe('criarAutenticacaoEmMemoria', () => {
  it('entra, avisa os ouvintes, sai; senha errada é recusada', async () => {
    const autenticacao = criarAutenticacaoEmMemoria([{ uid: 'u1', email: 'a@teste.local', senha: 's' }]);
    const avisos: unknown[] = [];
    const parar = autenticacao.observarConta((c) => avisos.push(c));
    const r = await autenticacao.entrar('a@teste.local', 'x');
    expect(r.ok ? null : r.erro.codigo).toBe('login.credenciaisInvalidas');
    expect(await autenticacao.entrar('a@teste.local', 's')).toEqual({
      ok: true,
      valor: { uid: 'u1', email: 'a@teste.local' },
    });
    expect(autenticacao.contaAtual()).toEqual({ uid: 'u1', email: 'a@teste.local' });
    parar();
    await autenticacao.sair();
    expect(autenticacao.contaAtual()).toBeNull();
    expect(avisos).toEqual([null, { uid: 'u1', email: 'a@teste.local' }]);
  });

  it('pode começar com uma conta logada e verificar se é admin', async () => {
    const conta = { uid: 'u2', email: null };
    const auth = criarAutenticacaoEmMemoria([], { ...conta, admin: true });
    expect(auth.contaAtual()).toEqual(conta);
    expect(await auth.ehAdminPlataforma()).toBe(true);
  });
});

describe('mensagemDoLogin (SHELL-24)', () => {
  it.each([
    ['auth/invalid-credential', 'E-mail ou senha incorretos.'],
    ['auth/wrong-password', 'E-mail ou senha incorretos.'],
    ['auth/user-not-found', 'E-mail ou senha incorretos.'],
    ['auth/too-many-requests', 'Muitas tentativas sem sucesso. Aguarde um momento.'],
    ['auth/network-request-failed', 'Falha de conexão. Verifique sua internet.'],
    ['auth/user-disabled', 'Erro ao entrar: Firebase: Error (auth/user-disabled).'],
    ['auth/invalid-email', 'Erro ao entrar: Firebase: Error (auth/invalid-email).'],
    ['auth/internal-error', 'Erro ao entrar: Firebase: Error (auth/internal-error).'],
  ])('%s → %s', (codigo, texto) => {
    expect(mensagemDoLogin(erroDoFirebase(erroFirebase(codigo)))).toBe(texto);
  });

  it('erro sem mensagem: o valor em texto, como o "+ err.message" de hoje', () => {
    expect(mensagemDoLogin(erroApp('erro.inesperado', { causa: 'falhou' }))).toBe('Erro ao entrar: falhou');
    expect(mensagemDoLogin(new Error('direto'))).toBe('Erro ao entrar: direto');
    expect(mensagemDoLogin(null)).toBe('Erro ao entrar: null');
  });
});
