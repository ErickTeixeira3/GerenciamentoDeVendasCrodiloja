// Casos de uso do produto (F14-T07.b; AF-33, DoD-15), em memória: as portas da plataforma sobre o banco em memória e
// falsos para os limites, o uso, a foto e o estoque. Conferem a ordem das recusas (a foto, os limites e o estoque antes
// de gravar), o que cada gravação leva e as regras da edição: o conflito de versão, o preço que vira `mudarPreco`, o
// custo que só ganha histórico quando muda (e só para quem vê custo) e a foto que muda só pelo formulário.
import { describe, expect, it, vi } from 'vitest';

import { SEM_LIMITES, type LimitesDoPlano } from '@plataforma/aplicacao/limites';
import type { ContadorDeUso } from '@plataforma/aplicacao/portas';
import { centavos } from '@plataforma/dominio/dinheiro';
import { erroApp, falha, sucesso } from '@plataforma/dominio/erros';
import { criarEntidadesV2 } from '@plataforma/infra/repositorioBaseV2';
import { AGORA_V2, criarContextoV2EmMemoria, DA_EMPRESA } from '../../../../tests/suporte/contextoV2';
import {
  COLECAO_DE_CUSTOS,
  COLECAO_DE_FOTOS,
  COLECAO_DE_PRODUTOS,
  CUSTOS_DOS_PRODUTOS,
  FOTOS_DOS_PRODUTOS,
  PRODUTOS,
} from '../colecoes';
import type { DadosDoProduto } from '../dominio/entidades';
import {
  alternarAtivoDoProduto,
  criarProduto,
  editarProduto,
  ESTOQUE_INVALIDO,
  excluirProduto,
  restaurarProduto,
  type AcertoDoCatalogo,
  type DependenciasDosProdutos,
  type EstoqueDoCatalogoV2,
  type FotoDoProduto,
} from './produtos';

const FOTO = 'data:image/webp;base64,AAAA';

const ok = <T>(r: { ok: true; valor: T } | { ok: false; erro: { codigo: string } }): T => {
  if (!r.ok) throw new Error(r.erro.codigo);
  return r.valor;
};

function preparar(opcoes: { readonly veCusto?: boolean } = {}) {
  const tudo = criarContextoV2EmMemoria([COLECAO_DE_PRODUTOS, COLECAO_DE_CUSTOS, COLECAO_DE_FOTOS]);
  const entidades = (colecao: string, entidade: string, versionada: boolean) =>
    criarEntidadesV2(colecao, tudo.ctx, { entidade, versionada, lojaId: null });
  const acerto = vi.fn<AcertoDoCatalogo>();
  const portas = {
    acerto,
    conferir: vi.fn<LimitesDoPlano['conferir']>(SEM_LIMITES.conferir),
    contar: vi.fn<ContadorDeUso['contar']>(),
    medir: vi.fn<FotoDoProduto['medir']>(() => sucesso({ bytes: 3, largura: 1, altura: 1 })),
    prepararAcerto: vi.fn<EstoqueDoCatalogoV2['prepararAcerto']>(() => Promise.resolve(sucesso(acerto))),
  };
  const deps: DependenciasDosProdutos = {
    unidadeDeTrabalho: tudo.ctx.unidadeDeTrabalho,
    relogio: tudo.ctx.relogio,
    geradorDeId: tudo.ctx.geradorDeId,
    contadorDeUso: { contar: portas.contar },
    limites: { conferir: portas.conferir },
    produtos: entidades(PRODUTOS, 'Produto', true),
    custos: entidades(CUSTOS_DOS_PRODUTOS, 'ProdutoCusto', false),
    fotos: entidades(FOTOS_DOS_PRODUTOS, 'FotoProduto', false),
    foto: { medir: portas.medir, miniatura: (foto, daTela) => daTela ?? foto },
    estoque: { prepararAcerto: portas.prepararAcerto },
    veCusto: opcoes.veCusto ?? true,
  };
  const ler = (caminho: string) => tudo.banco.ler(`${DA_EMPRESA}/${caminho}`);
  const usos = () => portas.contar.mock.calls.map(([, uso]) => [uso.recurso, uso.quantidade, uso.extras ?? null]);
  return { ...tudo, deps, portas, ler, usos };
}

const formulario: DadosDoProduto = {
  nome: 'Camiseta Ação',
  precoCentavos: centavos(1250),
  custoCentavos: centavos(400),
  categoriaId: '',
  colecaoId: 'col1',
};

describe('criar o produto (F14-T07.b)', () => {
  it('recusa a foto antes dos limites, o limite antes do estoque e o estoque fracionado antes de gravar', async () => {
    const t = preparar();
    t.portas.medir.mockReturnValueOnce(falha(erroApp('catalogo.fotoInvalida')));
    expect(await criarProduto(t.deps, { ...formulario, fotoUrl: FOTO })).toEqual(
      falha(erroApp('catalogo.fotoInvalida')),
    );
    expect(t.portas.conferir).not.toHaveBeenCalled();

    t.portas.conferir.mockImplementation((recurso) =>
      Promise.resolve(recurso === 'fotos' ? falha(erroApp('limite.excedido')) : SEM_LIMITES.conferir(recurso)),
    );
    expect(await criarProduto(t.deps, { ...formulario, fotoUrl: FOTO, estoqueInicial: 3 })).toEqual(
      falha(erroApp('limite.excedido')),
    );
    expect(t.portas.conferir.mock.calls.map(([recurso]) => recurso)).toEqual(['produtos', 'fotos']);
    expect(t.portas.prepararAcerto).not.toHaveBeenCalled();

    expect(await criarProduto(t.deps, { ...formulario, estoqueInicial: 2.5 })).toEqual(
      falha(erroApp(ESTOQUE_INVALIDO, { detalhes: { delta: 2.5 } })),
    );
    expect(t.portas.prepararAcerto).not.toHaveBeenCalled();
    expect(t.banco.caminhos()).toEqual([]);
  });

  it('sem foto e sem estoque: confere só o produto, conta o produto e não prepara o acerto', async () => {
    const t = preparar();
    const { id } = ok(await criarProduto(t.deps, formulario));
    expect(t.portas.conferir.mock.calls.map(([recurso]) => recurso)).toEqual(['produtos']);
    expect(t.portas.prepararAcerto).not.toHaveBeenCalled();
    expect(t.usos()).toEqual([['produtos', 1, null]]);
    expect(t.ler(`Produtos/${id}`)).toMatchObject({
      nome: 'Camiseta Ação',
      nomeBusca: 'camiseta acao',
      categoriaId: null,
      colecaoId: 'col1',
      ativo: true,
      miniatura: null,
      temFoto: false,
    });
    expect(t.ler(`FotosProdutos/${id}`)).toBeNull();
  });

  it('com foto e estoque: o produto simples, o custo com o histórico, a foto, o uso e o acerto num lote', async () => {
    const t = preparar();
    const { id } = ok(await criarProduto(t.deps, { ...formulario, fotoUrl: FOTO, estoqueInicial: 5, ativo: false }));
    expect(t.ler(`Produtos/${id}`)).toMatchObject({
      tipo: 'simples',
      controlaEstoque: true,
      disponivelEm: null,
      canais: ['pdv'],
      variantes: [{ id, unidade: 'un', casasDecimais: 0, ativo: true }],
      ativo: false,
      miniatura: FOTO,
      temFoto: true,
      versao: 1,
    });
    expect(t.ler(`ProdutosCustos/${id}`)).toMatchObject({
      porVariante: { [id]: { custoCentavos: 400, historico: [{ desde: AGORA_V2, custoCentavos: 400 }] } },
    });
    expect(t.ler(`FotosProdutos/${id}`)).toMatchObject({ dataUrl: FOTO, bytes: 3, largura: 1, altura: 1 });
    expect(t.usos()).toEqual([['fotos', 1, { produtos: 1 }]]);
    expect(t.portas.acerto).toHaveBeenCalledWith(expect.anything(), {
      produtoId: id,
      varianteId: id,
      delta: 5,
      motivo: 'Estoque inicial',
    });
  });
});

describe('editar o produto (F14-T07.b)', () => {
  it('o preço que muda é mudarPreco; o custo só ganha histórico quando muda, e só para quem vê custo', async () => {
    const t = preparar();
    const { id } = ok(await criarProduto(t.deps, formulario));
    ok(await editarProduto(t.deps, id, { ...formulario, nome: 'Camiseta' }, { versao: 1, fotoUrl: null }));
    expect(t.ler(`Auditoria/Produto-${id}-2`)).toMatchObject({ acao: 'editar' });
    expect(t.ler(`ProdutosCustos/${id}`)).toMatchObject({ versao: 1 });

    const novoPreco = { ...formulario, precoCentavos: centavos(1500), custoCentavos: centavos(500) };
    ok(await editarProduto(t.deps, id, novoPreco, { versao: 2, fotoUrl: null }));
    expect(t.ler(`Auditoria/Produto-${id}-3`)).toMatchObject({ acao: 'mudarPreco' });
    expect(t.ler(`ProdutosCustos/${id}`)).toMatchObject({
      versao: 2,
      porVariante: { [id]: { custoCentavos: 500, historico: [{ custoCentavos: 400 }, { custoCentavos: 500 }] } },
    });

    const semCusto = { ...t.deps, veCusto: false };
    ok(await editarProduto(semCusto, id, { ...novoPreco, custoCentavos: centavos(900) }, { versao: 3, fotoUrl: null }));
    expect(t.ler(`Produtos/${id}`)).toMatchObject({ versao: 4 });
    expect(t.ler(`ProdutosCustos/${id}`)).toMatchObject({ versao: 2, porVariante: { [id]: { custoCentavos: 500 } } });
  });

  it('sem custo gravado, a edição cria o custo da 1ª variante; sem `ativo` no formulário, a situação não muda', async () => {
    const t = preparar();
    const variantes = [{ id: 'v1' }, { id: 'v2' }];
    t.banco.semear(`${DA_EMPRESA}/Produtos/p9`, {
      nome: 'Antigo',
      precoCentavos: 900,
      ativo: false,
      variantes,
      versao: 1,
    });
    ok(await editarProduto(t.deps, 'p9', { ...formulario, custoCentavos: centavos(700) }));
    expect(t.ler('Produtos/p9')).toMatchObject({ ativo: false, versao: 2 });
    expect(t.ler('ProdutosCustos/p9')).toMatchObject({
      versao: 1,
      porVariante: { v1: { custoCentavos: 700, historico: [{ desde: AGORA_V2, custoCentavos: 700 }] } },
    });
  });

  it('o formulário desatualizado é recusado sem gravar, e o produto que falta não existe', async () => {
    const t = preparar();
    const { id } = ok(await criarProduto(t.deps, formulario));
    expect(await editarProduto(t.deps, id, formulario, { versao: 7, fotoUrl: null })).toEqual(
      falha(
        erroApp('concorrencia.conflito', {
          detalhes: { colecao: PRODUTOS, id, versaoEsperada: 7, versaoAtual: 1 },
        }),
      ),
    );
    expect(t.ler(`Produtos/${id}`)).toMatchObject({ versao: 1 });
    expect(await editarProduto(t.deps, 'p-x', formulario)).toEqual(
      falha(erroApp('documento.inexistente', { detalhes: { colecao: PRODUTOS, id: 'p-x' } })),
    );
  });

  it('a foto muda só pelo formulário: mede a nova, confere o limite da que volta e devolve o uso da removida', async () => {
    const t = preparar();
    const { id } = ok(await criarProduto(t.deps, formulario));
    t.portas.conferir.mockClear();
    t.portas.contar.mockClear();

    ok(await editarProduto(t.deps, id, { ...formulario, fotoUrl: FOTO }, { versao: 1, fotoUrl: null }));
    expect(t.portas.medir).toHaveBeenCalledWith(FOTO);
    expect(t.portas.conferir.mock.calls.map(([recurso]) => recurso)).toEqual(['fotos']);
    expect(t.usos()).toEqual([['fotos', 1, null]]);
    expect(t.ler(`Produtos/${id}`)).toMatchObject({ miniatura: FOTO, temFoto: true });

    t.portas.medir.mockClear();
    ok(await editarProduto(t.deps, id, { ...formulario, fotoUrl: FOTO }, { versao: 2, fotoUrl: FOTO }));
    expect(t.portas.medir).not.toHaveBeenCalled();
    expect(t.ler(`FotosProdutos/${id}`)).toMatchObject({ versao: 1 });

    ok(await editarProduto(t.deps, id, { ...formulario, fotoUrl: null }, { versao: 3, fotoUrl: FOTO }));
    expect(t.usos()).toEqual([
      ['fotos', 1, null],
      ['fotos', -1, null],
    ]);
    expect(t.ler(`FotosProdutos/${id}`)).toMatchObject({ excluido: true });
    expect(t.ler(`Produtos/${id}`)).toMatchObject({ miniatura: null, temFoto: false });

    t.portas.conferir.mockResolvedValueOnce(falha(erroApp('limite.excedido')));
    expect(await editarProduto(t.deps, id, { ...formulario, fotoUrl: FOTO }, { versao: 4, fotoUrl: null })).toEqual(
      falha(erroApp('limite.excedido')),
    );
    ok(await editarProduto(t.deps, id, { ...formulario, fotoUrl: FOTO }, { versao: 4, fotoUrl: null }));
    expect(t.ler(`Auditoria/FotoProduto-${id}-3`)).toMatchObject({ acao: 'restaurar' });
    expect(t.ler(`FotosProdutos/${id}`)).toMatchObject({ excluido: false });
  });
});

describe('ocultar, excluir e restaurar o produto (F14-T07.b)', () => {
  it('ocultar e ativar mudam só a situação, sem uso', async () => {
    const t = preparar();
    const { id } = ok(await criarProduto(t.deps, formulario));
    t.portas.contar.mockClear();
    ok(await alternarAtivoDoProduto(t.deps, id, true));
    expect(t.ler(`Auditoria/Produto-${id}-2`)).toMatchObject({ acao: 'ocultar' });
    ok(await alternarAtivoDoProduto(t.deps, id, false));
    expect(t.ler(`Auditoria/Produto-${id}-3`)).toMatchObject({ acao: 'ativar' });
    expect(t.ler(`Produtos/${id}`)).toMatchObject({ ativo: true });
    expect(t.portas.contar).not.toHaveBeenCalled();
    expect(await alternarAtivoDoProduto(t.deps, 'p-x', true)).toMatchObject({
      ok: false,
      erro: { codigo: 'documento.inexistente' },
    });
  });

  it('excluir devolve o uso uma vez; restaurar confere o limite, soma o uso e não refaz o que já está ativo', async () => {
    const t = preparar();
    const { id } = ok(await criarProduto(t.deps, formulario));
    t.portas.conferir.mockClear();
    t.portas.contar.mockClear();
    ok(await restaurarProduto(t.deps, id));
    expect(t.portas.conferir).not.toHaveBeenCalled();

    ok(await excluirProduto(t.deps, id));
    ok(await excluirProduto(t.deps, id));
    expect(t.usos()).toEqual([['produtos', -1, null]]);
    expect(t.ler(`Produtos/${id}`)).toMatchObject({ excluido: true, versao: 2 });

    t.portas.conferir.mockResolvedValueOnce(falha(erroApp('limite.excedido')));
    expect(await restaurarProduto(t.deps, id)).toEqual(falha(erroApp('limite.excedido')));
    ok(await restaurarProduto(t.deps, id));
    expect(t.ler(`Auditoria/Produto-${id}-3`)).toMatchObject({ acao: 'restaurar' });
    expect(t.ler(`Produtos/${id}`)).toMatchObject({ excluido: false, excluidoEm: null, excluidoPorUid: null });
    expect(t.usos()).toEqual([
      ['produtos', -1, null],
      ['produtos', 1, null],
    ]);
    expect(await restaurarProduto(t.deps, 'p-x')).toEqual(
      falha(erroApp('documento.inexistente', { detalhes: { colecao: PRODUTOS, id: 'p-x' } })),
    );
  });

  it('com foto: excluir e restaurar levam a foto junto e contam a foto com o produto (decisão 2b)', async () => {
    const t = preparar();
    const { id } = ok(await criarProduto(t.deps, { ...formulario, fotoUrl: FOTO }));
    t.portas.conferir.mockClear();
    t.portas.contar.mockClear();
    ok(await excluirProduto(t.deps, id));
    expect(t.ler(`FotosProdutos/${id}`)).toMatchObject({ excluido: true });
    t.portas.conferir.mockImplementation((recurso) =>
      Promise.resolve(recurso === 'fotos' ? falha(erroApp('limite.excedido')) : SEM_LIMITES.conferir(recurso)),
    );
    expect(await restaurarProduto(t.deps, id)).toEqual(falha(erroApp('limite.excedido')));
    expect(t.ler(`Produtos/${id}`)).toMatchObject({ excluido: true });
    t.portas.conferir.mockImplementation(SEM_LIMITES.conferir);
    ok(await restaurarProduto(t.deps, id));
    expect(t.ler(`FotosProdutos/${id}`)).toMatchObject({ excluido: false });
    expect(t.usos()).toEqual([
      ['fotos', -1, { produtos: -1 }],
      ['fotos', 1, { produtos: 1 }],
    ]);
  });
});
