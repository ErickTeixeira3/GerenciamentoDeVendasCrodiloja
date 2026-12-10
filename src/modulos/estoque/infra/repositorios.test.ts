import { describe, expect, it } from 'vitest';

import { aguardarAvisos, criarContextoEmMemoria } from '@plataforma/infra/contextoEmMemoria';
import { COLECAO_DE_DEPOSITOS } from '../colecoes';
import { criarRepositoriosDoEstoque } from './repositorios';

function preparar() {
  const tudo = criarContextoEmMemoria([COLECAO_DE_DEPOSITOS]);
  return { ...tudo, repos: criarRepositoriosDoEstoque(tudo.ctx) };
}

describe('repositório de depósitos', () => {
  it('cria pelo nome ou pelo objeto da tela, atualiza só o que veio e exclui', async () => {
    const { banco, repos } = preparar();
    await repos.depositos.criar('  Loja  ');
    await repos.depositos.criar({ nome: ' Feira ', descricao: ' fds ', padrao: 1 });
    await repos.depositos.criar({});
    expect(banco.ler('Depositos/id-1')).toMatchObject({ nome: 'Loja', descricao: '', padrao: false });
    expect(banco.ler('Depositos/id-2')).toMatchObject({ nome: 'Feira', descricao: 'fds', padrao: true });
    expect(banco.ler('Depositos/id-3')).toMatchObject({ nome: '', descricao: '' });

    await repos.depositos.atualizar('id-1', { nome: ' Loja 1 ', descricao: ' x ', padrao: 'sim' });
    await repos.depositos.atualizar('id-2', {});
    expect(banco.ler('Depositos/id-1')).toMatchObject({ nome: 'Loja 1', descricao: 'x', padrao: true });
    await repos.depositos.excluir('id-3');

    let tela: Record<string, unknown>[] = [];
    repos.depositos.ouvirParaTelaV1(
      (l) => (tela = l),
      () => undefined,
    );
    await aguardarAvisos();
    expect(tela.map((d) => d['nome'])).toEqual(['Feira', 'Loja 1']);
  });
});
