// `Usuarios/{uid}` no emulador (F12-T06, AF-12): no primeiro acesso, a entrada na loja grava o `ultimoContexto` e o
// `TermosGate` grava os aceites, ao mesmo tempo. Pelo repositório único, as duas passam por transações, que relêem o
// documento e sobem a `versao` em 1, com as regras v2 ativas: nenhuma se perde. As regras negam a transação que perde a
// disputa (a versão confere antes da precondição), por isso o repositório põe as do aparelho numa fila e tenta mais uma
// vez a negada, que vem de outro aparelho. Dados sintéticos.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CONTA, criarAparelho, limparEmulador, type Aparelho } from './suporte';

const USUARIO = `Usuarios/${CONTA.uid}`;
const ACEITES = [
  { documento: 'termos_uso', versao: '1.0', em: new Date('2026-12-22T12:00:00Z') },
  { documento: 'politica_privacidade', versao: '1.0', em: new Date('2026-12-22T12:00:00Z') },
];

describe('Usuarios/{uid}: as duas gravações do primeiro acesso (F12-T06, AF-12)', () => {
  let aparelhos: Aparelho[] = [];
  beforeEach(limparEmulador);
  afterEach(async () => {
    await Promise.all(aparelhos.map((a) => a.encerrar()));
    aparelhos = [];
  });

  it('o ultimoContexto e os aceites ao mesmo tempo, sem o documento: ficam os dois, com a versão 2', async () => {
    const a = criarAparelho();
    aparelhos.push(a);
    const [contexto, aceites] = await Promise.all([
      a.app.usuario.salvarUltimoContexto(CONTA.uid, { empresaId: 'crodiloja', lojaId: 'principal' }),
      a.app.usuario.salvarAceites(CONTA.uid, ACEITES),
    ]);
    expect(contexto).toEqual({ ok: true, valor: undefined });
    expect(aceites).toEqual({ ok: true, valor: undefined });
    const doc = await a.ler(USUARIO);
    expect(doc).toMatchObject({
      ultimoContexto: { empresaId: 'crodiloja', lojaId: 'principal' },
      versao: 2,
      criadoPorUid: CONTA.uid,
      excluido: false,
    });
    expect(doc?.['aceites']).toHaveLength(2);
  });

  it('pela entrada na loja e pelo TermosGate, em dois aparelhos da conta: nenhuma gravação se perde', async () => {
    const a = criarAparelho();
    const b = criarAparelho();
    aparelhos.push(a, b);
    const [entrada, aceites] = await Promise.all([
      a.app.entrarNaLoja(CONTA, { empresaId: 'crodiloja', lojaId: 'principal' }),
      b.app.usuario.salvarAceites(CONTA.uid, ACEITES),
    ]);
    expect(entrada.ok).toBe(true);
    expect(aceites.ok).toBe(true);
    // A entrada não espera o `ultimoContexto`: ele chega logo depois.
    await expect
      .poll(async () => (await a.ler(USUARIO))?.['ultimoContexto'], { timeout: 10_000 })
      .toEqual({ empresaId: 'crodiloja', lojaId: 'principal' });
    const doc = await a.ler(USUARIO);
    expect(doc?.['versao']).toBe(2);
    expect(doc?.['aceites']).toHaveLength(2);
    const perfil = await b.app.usuario.lerPerfil(CONTA.uid);
    expect(perfil.ok && perfil.valor?.ultimoContexto).toEqual({ empresaId: 'crodiloja', lojaId: 'principal' });
  });

  it('dois aparelhos gravam ao mesmo tempo, sobre o documento que já existe: as duas ficam, com a versão 3', async () => {
    const a = criarAparelho();
    const b = criarAparelho();
    aparelhos.push(a, b);
    expect((await a.app.usuario.salvarAceites(CONTA.uid, ACEITES.slice(0, 1))).ok).toBe(true);
    const [contexto, aceites] = await Promise.all([
      a.app.usuario.salvarUltimoContexto(CONTA.uid, { empresaId: 'crodiloja', lojaId: 'principal' }),
      b.app.usuario.salvarAceites(CONTA.uid, ACEITES),
    ]);
    expect(contexto.ok).toBe(true);
    expect(aceites.ok).toBe(true);
    const doc = await a.ler(USUARIO);
    expect(doc).toMatchObject({ ultimoContexto: { empresaId: 'crodiloja', lojaId: 'principal' }, versao: 3 });
    expect(doc?.['aceites']).toHaveLength(2);
  });
});
