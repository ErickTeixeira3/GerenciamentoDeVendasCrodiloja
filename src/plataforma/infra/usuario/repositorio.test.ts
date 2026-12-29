import { describe, expect, it } from 'vitest';

import type { UnidadeDeTrabalho } from '../../aplicacao/unidadeDeTrabalho';
import { erroApp, falha } from '../../dominio/erros';

import { COLECAO_DE_USUARIOS } from '../../modulo.dados';
import { chaveDaColecao, criarRegistroDeColecoes } from '../../registros/colecoes';
import { criarFonteEmMemoria } from '../fonteDeDados';
import { criarBancoEmMemoria } from '../unidadeDeTrabalho/memoria';
import { criarRepositorioDeUsuario } from './repositorio';

const CHAVE = chaveDaColecao(COLECAO_DE_USUARIOS);

describe('criarRepositorioDeUsuario (F8-T13)', () => {
  it('cria e atualiza aceites preservando a versão e metadados', async () => {
    const agora = new Date('2026-12-17T14:00:00Z');
    const banco = criarBancoEmMemoria({ agora: () => agora });
    const fonte = criarFonteEmMemoria(banco, criarRegistroDeColecoes([COLECAO_DE_USUARIOS]));
    const repo = criarRepositorioDeUsuario(CHAVE, fonte.leitorGlobal(), fonte.unidadeGlobal());

    expect(await repo.lerPerfil('u1')).toEqual({ ok: true, valor: null });

    const r1 = await repo.salvarAceites('u1', [{ documento: 'termos_uso', versao: '1.0', em: agora }]);
    expect(r1.ok).toBe(true);

    const lido1 = await repo.lerPerfil('u1');
    expect(lido1.ok).toBe(true);
    const perfil1 = lido1.ok ? lido1.valor : null;
    expect(perfil1?.versao).toBe(1);
    expect(perfil1?.aceites).toHaveLength(1);

    const r2 = await repo.salvarAceites('u1', [
      { documento: 'termos_uso', versao: '1.0', em: agora },
      { documento: 'politica_privacidade', versao: '1.0', em: agora },
    ]);
    expect(r2.ok).toBe(true);

    const lido2 = await repo.lerPerfil('u1');
    expect(lido2.ok).toBe(true);
    const perfil2 = lido2.ok ? lido2.valor : null;
    expect(perfil2?.versao).toBe(2);
    expect(perfil2?.aceites).toHaveLength(2);
  });

  // A disputa das duas gravações (transações ao mesmo tempo) é conferida no emulador: tests/integracao/usuario.test.ts.
  it('o último contexto e os aceites do primeiro acesso ficam os dois, com a versão 2 (F12-T06, AF-12)', async () => {
    const agora = new Date('2026-12-22T14:00:00Z');
    const banco = criarBancoEmMemoria({ agora: () => agora });
    const fonte = criarFonteEmMemoria(banco, criarRegistroDeColecoes([COLECAO_DE_USUARIOS]));
    const repo = criarRepositorioDeUsuario(CHAVE, fonte.leitorGlobal(), fonte.unidadeGlobal());

    const contexto = await repo.salvarUltimoContexto('u1', { empresaId: 'crodiloja', lojaId: 'principal' });
    const aceites = await repo.salvarAceites('u1', [{ documento: 'termos_uso', versao: '1.0', em: agora }]);
    expect(contexto.ok && aceites.ok).toBe(true);
    const lido = await repo.lerPerfil('u1');
    expect(lido.ok && lido.valor).toMatchObject({
      ultimoContexto: { empresaId: 'crodiloja', lojaId: 'principal' },
      aceites: [{ documento: 'termos_uso', versao: '1.0' }],
      versao: 2,
    });
    expect(banco.ler('Usuarios/u1')).toMatchObject({
      criadoPorUid: 'u1',
      schemaVersao: 2,
      excluido: false,
      preferencias: {},
    });

    expect((await repo.salvarUltimoContexto('u1', { empresaId: 'crodiloja', lojaId: 'filial' })).ok).toBe(true);
    const depois = await repo.lerPerfil('u1');
    expect(depois.ok && depois.valor).toMatchObject({ ultimoContexto: { lojaId: 'filial' }, versao: 3 });
    expect(depois.ok && depois.valor?.aceites).toHaveLength(1);
  });

  it('o perfil que não pôde ser lido volta com o motivo, e não como "não existe" (F14-T05, AF-51)', async () => {
    const banco = criarBancoEmMemoria({ agora: () => new Date('2026-12-22T14:00:00Z') });
    const fonte = criarFonteEmMemoria(banco, criarRegistroDeColecoes([COLECAO_DE_USUARIOS]));
    const semRede = erroApp('rede.indisponivel');
    const leitor = { ...fonte.leitorGlobal(), lerDocumento: async () => Promise.reject(semRede) };
    const repo = criarRepositorioDeUsuario(CHAVE, leitor, fonte.unidadeGlobal());
    expect(await repo.lerPerfil('u1')).toEqual(falha(semRede));
  });

  it('um último contexto malformado é lido como nenhum', async () => {
    const banco = criarBancoEmMemoria({ agora: () => new Date('2026-12-22T14:00:00Z') });
    banco.semear('Usuarios/u1', { nome: 'Ana', aceites: 'x', ultimoContexto: { empresaId: 'e1' }, versao: 4 });
    const fonte = criarFonteEmMemoria(banco, criarRegistroDeColecoes([COLECAO_DE_USUARIOS]));
    const repo = criarRepositorioDeUsuario(CHAVE, fonte.leitorGlobal(), fonte.unidadeGlobal());
    const lido = await repo.lerPerfil('u1');
    expect(lido.ok && lido.valor).toMatchObject({ nome: 'Ana', aceites: [], ultimoContexto: null, versao: 4 });
  });

  it('no aparelho, as gravações vão em fila; a negada (outro aparelho) é tentada mais uma vez, e as outras falhas não', async () => {
    const banco = criarBancoEmMemoria({ agora: () => new Date('2026-12-22T14:00:00Z') });
    const fonte = criarFonteEmMemoria(banco, criarRegistroDeColecoes([COLECAO_DE_USUARIOS]));
    const real = fonte.unidadeGlobal();
    const eventos: string[] = [];
    let negar = 1;
    let semRede = false;
    const uow: UnidadeDeTrabalho = {
      lote: () => real.lote(),
      async emTransacao(executar) {
        eventos.push('início');
        await Promise.resolve();
        if (semRede) return falha(erroApp('rede.indisponivel'));
        if (negar > 0) {
          negar -= 1;
          eventos.push('negada');
          return falha(erroApp('acesso.negado'));
        }
        const r = await real.emTransacao(executar);
        eventos.push('fim');
        return r;
      },
    };
    const repo = criarRepositorioDeUsuario(CHAVE, fonte.leitorGlobal(), uow);
    const [a, b] = await Promise.all([
      repo.salvarUltimoContexto('u1', { empresaId: 'e1', lojaId: 'l1' }),
      repo.salvarAceites('u1', []),
    ]);
    expect(a.ok && b.ok).toBe(true);
    expect(eventos).toEqual(['início', 'negada', 'início', 'fim', 'início', 'fim']);
    expect(banco.ler('Usuarios/u1')).toMatchObject({ versao: 2, ultimoContexto: { lojaId: 'l1' } });

    semRede = true;
    eventos.length = 0;
    expect(await repo.salvarAceites('u1', [])).toMatchObject({ ok: false, erro: { codigo: 'rede.indisponivel' } });
    expect(eventos).toEqual(['início']);
    // Uma falha não trava a fila.
    semRede = false;
    expect((await repo.salvarUltimoContexto('u1', { empresaId: 'e1', lojaId: 'l2' })).ok).toBe(true);
  });
});
