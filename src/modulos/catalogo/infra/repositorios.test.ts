import { describe, expect, it } from 'vitest';

import { aguardarAvisos, criarContextoEmMemoria } from '@plataforma/infra/contextoEmMemoria';
import { COLECAO_DE_CATEGORIAS, COLECAO_DE_COLECOES, COLECAO_DE_PRODUTOS } from '../colecoes';
import { criarRepositoriosDoCatalogo } from './repositorios';

type Log = { acao: string; detalhes: string; alteracoes?: unknown };

function preparar() {
  const tudo = criarContextoEmMemoria([COLECAO_DE_CATEGORIAS, COLECAO_DE_COLECOES, COLECAO_DE_PRODUTOS]);
  return { ...tudo, repos: criarRepositoriosDoCatalogo(tudo.ctx) };
}

const ultimoLog = (doc: Record<string, unknown> | null) => ((doc?.['historicoLogs'] ?? []) as Log[]).at(-1);

describe('repositórios do catálogo', () => {
  it('categoria: cria com Nome e nome; renomeia com o nome antigo lido do cache; exclui', async () => {
    const { banco, repos } = preparar();
    expect(await repos.categorias.criar('Anéis')).toEqual({ ok: true, valor: { id: 'id-1' } });
    expect(banco.ler('Categorias/id-1')).toMatchObject({ Nome: 'Anéis', nome: 'Anéis', excluido: false });
    expect(ultimoLog(banco.ler('Categorias/id-1'))).toMatchObject({ detalhes: 'Categoria "Anéis" criada' });

    await repos.categorias.renomear('id-1', 'Aneis');
    expect(ultimoLog(banco.ler('Categorias/id-1'))).toMatchObject({
      acao: 'EDICAO',
      detalhes: 'Categoria renomeada para "Aneis"',
      alteracoes: { nome: { de: 'Anéis', para: 'Aneis' } },
    });
    await repos.categorias.renomear('id-1', 'Aneis', 'Aneis');
    expect(ultimoLog(banco.ler('Categorias/id-1'))?.alteracoes).toEqual({ nome: { para: 'Aneis' } });

    await repos.colecoes.criar('Verão');
    expect(ultimoLog(banco.ler('Colecoes/id-2'))).toMatchObject({ detalhes: 'Coleção "Verão" criada' });
    await repos.colecoes.renomear('nao-existe', 'X');
    await repos.categorias.excluir('id-1');
    expect(banco.ler('Categorias/id-1')).toMatchObject({ excluido: true });
  });

  it('a tela recebe as ativas por nome e a lista completa em allWithDeleted; ouvir entrega o domínio', async () => {
    const { banco, repos } = preparar();
    banco.semear('Categorias/b', { Nome: 'brincos' });
    banco.semear('Categorias/a', { nome: 'Anéis' });
    banco.semear('Categorias/x', { nome: 'Antiga', excluido: true });
    let tela: Record<string, unknown>[] = [];
    repos.categorias.ouvirParaTelaV1(
      (lista) => (tela = lista),
      () => undefined,
    );
    const estados: unknown[] = [];
    repos.categorias.ouvir((e) => estados.push(e));
    await aguardarAvisos();
    expect(tela.map((c) => c['nome'])).toEqual(['Anéis', 'brincos']);
    expect((tela as unknown as { allWithDeleted: unknown[] }).allWithDeleted).toHaveLength(3);
    expect(estados[0]).toEqual({ situacao: 'carregando' });
    expect(estados[1]).toMatchObject({ situacao: 'pronto' });
  });

  it('produto: cria com preço em reais arredondado, coleção como referência e log com vírgula', async () => {
    const { banco, repos } = preparar();
    await repos.produtos.criar({ nome: 'Brinco', preco: '12.505', categoriaId: 'c1', colecaoId: 'k1', estoque: 3 });
    const doc = banco.ler('Produtos/id-1');
    expect(doc).toMatchObject({
      nome: 'Brinco',
      preco: 12.51,
      precoCusto: 0,
      categoria: 'c1',
      fotoUrl: '',
      ativo: null,
      estoque: 3,
      estoquePorDeposito: {},
      colecao: { id: 'k1', caminho: 'Colecoes/k1' },
    });
    expect(ultimoLog(doc)).toMatchObject({ detalhes: 'Produto "Brinco" criado (R$ 12,51 | Est: 3)' });

    await repos.produtos.criar({ nome: 'Anel', preco: 5, ativo: false });
    expect(banco.ler('Produtos/id-2')).toMatchObject({ ativo: false, colecao: null, estoque: 0 });
  });

  it('produto: edição com o anterior registra as diferenças; mudança de preço só quando o preço mudou', async () => {
    const { banco, repos } = preparar();
    await repos.produtos.criar({ nome: 'Brinco', preco: 10 });
    const anterior = { nome: 'Brinco', preco: 10, precoCusto: 0, categoriaId: '', colecaoId: '', estoque: 0 };

    await repos.produtos.atualizar('id-1', { ...anterior, nome: 'Brinco G' }, anterior);
    expect(ultimoLog(banco.ler('Produtos/id-1'))).toEqual(
      expect.objectContaining({ acao: 'EDICAO', detalhes: 'Edição (nome: "Brinco" -> "Brinco G")' }),
    );

    await repos.produtos.atualizar(
      'id-1',
      { nome: 'Brinco G', preco: 12.5, precoCusto: 4, categoriaId: 'c', colecaoId: 'k', estoque: 2, ativo: true },
      anterior,
    );
    const log = ultimoLog(banco.ler('Produtos/id-1'));
    expect(log?.acao).toBe('MUDANCA_PRECO_PRODUTO');
    expect(log?.detalhes).toBe(
      'Edição (nome: "Brinco" -> "Brinco G", preço: R$ 10,00 -> R$ 12,50, custo: R$ 0,00 -> R$ 4,00, ' +
        'categoria alterada, coleção alterada, estoque: 0 -> 2)',
    );
    expect(banco.ler('Produtos/id-1')).toMatchObject({ ativo: true, estoque: 2, colecao: { id: 'k' } });

    await repos.produtos.atualizar('id-1', { nome: 'Brinco G', preco: 12.5, estoque: 1, estoquePorDeposito: { d: 1 } });
    expect(ultimoLog(banco.ler('Produtos/id-1'))).toMatchObject({
      acao: 'EDICAO',
      detalhes: 'Produto "Brinco G" editado (R$ 12,50)',
      alteracoes: { preco: 12.5, precoCusto: 0, estoque: 1 },
    });
    await repos.produtos.atualizar('id-1', { nome: 'Brinco G', preco: 12.5 });
    expect(ultimoLog(banco.ler('Produtos/id-1'))?.alteracoes).toEqual({ preco: 12.5, precoCusto: 0 });
  });

  it('produto: alterna o ativo, exclui e a tela recebe o produto normalizado', async () => {
    const { banco, repos } = preparar();
    await repos.produtos.criar({ nome: 'Brinco', preco: 10, ativo: true });
    await repos.produtos.alternarAtivo('id-1', true);
    expect(ultimoLog(banco.ler('Produtos/id-1'))).toMatchObject({ detalhes: 'Produto ocultado no PDV' });
    await repos.produtos.alternarAtivo('id-1', false);
    expect(ultimoLog(banco.ler('Produtos/id-1'))).toMatchObject({ detalhes: 'Produto ativado no PDV' });

    let tela: Record<string, unknown>[] = [];
    repos.produtos.ouvirParaTelaV1(
      (l) => (tela = l),
      () => undefined,
    );
    const estados: { situacao: string; valor?: unknown[] }[] = [];
    repos.produtos.ouvir((e) => estados.push(e));
    await aguardarAvisos();
    expect(tela[0]).toMatchObject({ id: 'id-1', nome: 'Brinco', ativo: true, colecaoId: '' });
    expect(estados.at(-1)?.valor).toHaveLength(1);

    await repos.produtos.excluir('id-1');
    expect(tela).toEqual([]);
    expect(banco.ler('Produtos/id-1')).toMatchObject({ excluido: true });
  });
});
