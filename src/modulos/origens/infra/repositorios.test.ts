import { describe, expect, it } from 'vitest';

import { aguardarAvisos, criarContextoEmMemoria } from '@plataforma/infra/contextoEmMemoria';
import { COLECAO_DE_ORIGENS } from '../colecoes';
import { criarRepositoriosDeOrigens } from './repositorios';

function preparar() {
  const tudo = criarContextoEmMemoria([COLECAO_DE_ORIGENS]);
  return { ...tudo, repos: criarRepositoriosDeOrigens(tudo.ctx) };
}

describe('repositório de origens', () => {
  it('grava em Eventos (o nome na raiz), com o depósito vinculado', async () => {
    const { banco, repos } = preparar();
    await repos.origens.criar('Feira');
    await repos.origens.criar('Loja', 'd1');
    expect(banco.ler('Eventos/id-1')).toMatchObject({ nome: 'Feira', depositoId: null });
    expect(banco.ler('Eventos/id-2')).toMatchObject({ nome: 'Loja', depositoId: 'd1' });

    await repos.origens.atualizar('id-1', 'Feira 2');
    expect(banco.ler('Eventos/id-1')).toMatchObject({ nome: 'Feira 2', depositoId: null });
    await repos.origens.atualizar('id-1', 'Feira 3', '');
    await repos.origens.definirDeposito('id-2', null);
    expect(banco.ler('Eventos/id-2')).toMatchObject({ depositoId: null });
    await repos.origens.excluir('id-2');

    let tela: Record<string, unknown>[] = [];
    repos.origens.ouvirParaTelaV1(
      (l) => (tela = l),
      () => undefined,
    );
    await aguardarAvisos();
    expect(tela.map((o) => o['nome'])).toEqual(['Feira 3']);
  });
});
