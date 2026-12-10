import { describe, expect, it } from 'vitest';

import { declararColecao } from '../registros/colecoes';
import { AGORA_DOS_TESTES, aguardarAvisos, APP_VERSAO_DOS_TESTES, criarContextoEmMemoria } from './contextoEmMemoria';
import { criarRepositorioBaseV1, gravarEConfirmar } from './repositorioBaseV1';

const DECLARACOES = [declararColecao('empresa', 'Coisas', { dono: 'teste' })];
const EM = AGORA_DOS_TESTES.toISOString();
// F3-T07: cada entrada leva a versão do app que gravou.
const LOG = { por: 'u1@teste.local', uid: 'u1', em: EM, appVersao: APP_VERSAO_DOS_TESTES };

function preparar() {
  const tudo = criarContextoEmMemoria(DECLARACOES);
  return { ...tudo, repo: criarRepositorioBaseV1('empresa/Coisas', tudo.ctx) };
}

describe('repositório base v1', () => {
  it('criar grava os metadados de hoje e a primeira entrada do histórico', async () => {
    const { banco, repo } = preparar();
    const r = await repo.criar({ nome: 'A' }, { acao: 'CRIACAO', detalhes: 'Coisa criada', alteracoes: { nome: 'A' } });
    expect(r).toEqual({ ok: true, valor: { id: 'id-1' } });
    expect(banco.ler('Coisas/id-1')).toEqual({
      nome: 'A',
      excluido: false,
      criadoEm: AGORA_DOS_TESTES,
      atualizadoEm: AGORA_DOS_TESTES,
      criadoPor: 'u1@teste.local',
      criadoPorUid: 'u1',
      atualizadoPor: 'u1@teste.local',
      historicoLogs: [{ acao: 'CRIACAO', ...LOG, detalhes: 'Coisa criada', alteracoes: { nome: 'A' } }],
    });
  });

  it('atualizar, excluir (lógico) e restaurar acrescentam ao histórico', async () => {
    const { banco, repo } = preparar();
    await repo.criar({ nome: 'A' }, { acao: 'CRIACAO' });
    expect((await repo.atualizar('id-1', { nome: 'B' }, { acao: 'EDICAO', detalhes: 'x' })).ok).toBe(true);
    expect((await repo.excluir('id-1', { acao: 'EXCLUSAO' }, { ativo: false })).ok).toBe(true);
    const excluido = banco.ler('Coisas/id-1');
    expect(excluido).toMatchObject({
      nome: 'B',
      excluido: true,
      ativo: false,
      excluidoEm: AGORA_DOS_TESTES,
      excluidoPor: 'u1@teste.local',
      excluidoPorUid: 'u1',
    });
    expect((await repo.restaurar('id-1', { acao: 'RESTAURACAO' })).ok).toBe(true);
    const doc = banco.ler('Coisas/id-1');
    expect(doc).toMatchObject({ excluido: false, restauradoEm: AGORA_DOS_TESTES, restauradoPor: 'u1@teste.local' });
    expect(((doc?.['historicoLogs'] ?? []) as { acao: string }[]).map((e) => e.acao)).toEqual([
      'CRIACAO',
      'EDICAO',
      'EXCLUSAO',
      'RESTAURACAO',
    ]);
    expect(doc?.['historicoLogs']).toContainEqual({ acao: 'CRIACAO', ...LOG, detalhes: '' });
  });

  it('atualizar um documento que não existe devolve o erro, sem gravar', async () => {
    const { banco, repo } = preparar();
    const r = await repo.atualizar('nao-existe', { nome: 'X' }, { acao: 'EDICAO' });
    expect(r.ok ? null : r.erro.codigo).toBe('documento.inexistente');
    expect(banco.caminhos()).toEqual([]);
  });

  it('um lote recusado no aparelho não chega a ser enviado', async () => {
    const { ctx } = preparar();
    const r = await gravarEConfirmar(ctx.unidadeDeTrabalho, (lote) => {
      for (let i = 0; i < 501; i++) lote.criar({ colecao: 'empresa/Coisas', id: `c${i}` }, {});
    });
    expect(r.ok ? null : r.erro.codigo).toBe('lote.grandeDemais');
  });

  it('ouve os documentos e lê do cache', async () => {
    const { banco, repo } = preparar();
    banco.semear('Coisas/a', { nome: 'A' });
    const ids: string[][] = [];
    repo.ouvirDocumentos(
      (docs) => ids.push(docs.map((d) => d.id)),
      () => undefined,
    );
    await aguardarAvisos();
    expect(ids).toEqual([['a']]);
    expect(await repo.lerDoCache('a')).toEqual({ nome: 'A' });
    expect(repo.alvo('a')).toEqual({ colecao: 'empresa/Coisas', id: 'a' });
  });
});
