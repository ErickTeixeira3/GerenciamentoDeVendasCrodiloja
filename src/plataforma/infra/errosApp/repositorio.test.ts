import { describe, expect, it, vi } from 'vitest';

import { erroApp, falha } from '../../dominio/erros';

import { COLECAO_DE_ERROS } from '../../modulo.dados';
import { chaveDaColecao, criarRegistroDeColecoes } from '../../registros/colecoes';
import { criarArmazenamentoEmMemoria } from '../adaptadores';
import { criarAutenticacaoEmMemoria } from '../auth/memoria';
import { criarFonteEmMemoria } from '../fonteDeDados';
import { criarBancoEmMemoria } from '../unidadeDeTrabalho/memoria';
import { CHAVE_ANTIGA_DOS_ENVIADOS, chaveDosEnviados, criarRepositorioDeErrosApp } from './repositorio';

const CHAVE = chaveDaColecao(COLECAO_DE_ERROS);

function montar(logado = true, armazenamento = criarArmazenamentoEmMemoria()) {
  const agora = new Date('2026-12-17T14:00:00Z');
  const relogio = { agora: () => agora };
  const banco = criarBancoEmMemoria(relogio);
  const colecoes = criarRegistroDeColecoes([COLECAO_DE_ERROS]);
  const fonte = criarFonteEmMemoria(banco, colecoes);
  const autenticacao = criarAutenticacaoEmMemoria([], logado ? { uid: 'u1', email: 'u1@teste.local' } : null);
  const repo = criarRepositorioDeErrosApp({
    colecao: CHAVE,
    leitor: fonte.leitorGlobal(),
    unidadeDeTrabalho: fonte.unidadeGlobal(),
    autenticacao,
    relogio,
    armazenamento,
    appVersao: '0.0.0+abc',
  });
  return { banco, repo, armazenamento };
}

describe('criarRepositorioDeErrosApp (F8-T08)', () => {
  it('grava erro com id determinístico, deduplica reenvios e lista para o diagnóstico', async () => {
    const { banco, repo } = montar(true);
    const criarErro = () => new Error('Falha no PDV');
    await repo.registrar(criarErro(), { rota: '/pdv', empresaId: 'crodiloja', lojaId: 'principal' });
    await repo.registrar(criarErro(), { rota: '/pdv', empresaId: 'crodiloja', lojaId: 'principal' });

    const caminhos = banco.caminhos();
    expect(caminhos).toHaveLength(1);
    expect(caminhos[0]).toMatch(/^ErrosApp\/u1-2026-12-17-[0-9a-f]{8}$/);

    const listados = await repo.listar(10);
    expect(listados.ok).toBe(true);
    const itens = listados.ok ? listados.valor : [];
    expect(itens).toHaveLength(1);
    expect(itens[0]?.mensagem).toBe('Falha no PDV');
    expect(itens[0]?.appVersao).toBe('0.0.0+abc');
  });

  it('guarda os enviados numa chave com a conta, a empresa e a loja, e apaga a chave antiga (F12-T07, AF-22)', async () => {
    const armazenamento = criarArmazenamentoEmMemoria();
    armazenamento.gravar(CHAVE_ANTIGA_DOS_ENVIADOS, JSON.stringify(['u1-2026-12-17-00000000']));
    const { repo } = montar(true, armazenamento);
    expect(armazenamento.ler(CHAVE_ANTIGA_DOS_ENVIADOS)).toBeNull();

    await repo.registrar(new Error('Falha no PDV'), { rota: '/pdv', empresaId: 'crodiloja', lojaId: 'principal' });
    await repo.registrar(new Error('Falha no login'), { rota: '/login' });

    expect(armazenamento.chaves().slice().sort()).toEqual([
      'erros:u1:crodiloja:principal:enviados',
      'erros:u1:enviados',
    ]);
    expect(chaveDosEnviados('u1', 'crodiloja', 'outra')).toBe('erros:u1:crodiloja:outra:enviados');
    expect(chaveDosEnviados('u1', 'crodiloja', null)).toBe('erros:u1:enviados');
    expect(armazenamento.ler(chaveDosEnviados('u1', 'crodiloja', 'outra'))).toBeNull();
  });

  it('não grava nada quando não há conta logada', async () => {
    const { banco, repo } = montar(false);
    await repo.registrar(new Error('Anonimo'), { rota: '/login' });
    expect(banco.caminhos()).toHaveLength(0);
  });

  it('a lista que não pôde ser lida volta com o motivo, e o registro que falha fica no console (F14-T05, AF-51)', async () => {
    const semRede = erroApp('rede.indisponivel');
    const avisos = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const quebrou = new Error('quebrou');
    const repo = criarRepositorioDeErrosApp({
      colecao: CHAVE,
      leitor: {
        lerDocumento: async () => Promise.reject(semRede),
        consultarColecao: async () => Promise.reject(semRede),
      } as unknown as Parameters<typeof criarRepositorioDeErrosApp>[0]['leitor'],
      unidadeDeTrabalho: {
        lote: () => {
          throw quebrou;
        },
      } as unknown as Parameters<typeof criarRepositorioDeErrosApp>[0]['unidadeDeTrabalho'],
      autenticacao: criarAutenticacaoEmMemoria([], { uid: 'u1', email: 'u1@teste.local' }),
      relogio: { agora: () => new Date('2026-12-17T14:00:00Z') },
      armazenamento: criarArmazenamentoEmMemoria(),
      appVersao: '0.0.0+abc',
    });
    expect(await repo.listar(10)).toEqual(falha(semRede));
    await expect(repo.registrar(new Error('Falha no PDV'), { rota: '/pdv' })).resolves.toBeUndefined();
    expect(avisos).toHaveBeenCalledWith('ErrosApp: não foi possível registrar o erro.', quebrou);
    avisos.mockRestore();
  });
});
