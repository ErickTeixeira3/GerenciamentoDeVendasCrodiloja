// Repositório v2 do catálogo com o estoque v2 (F6-T02.c, F13-T02), fora de `src/` porque junta dois módulos, como o
// `app/`: o produto da tela sobre os documentos v2 (variante única, custo em `ProdutosCustos`, foto em `FotosProdutos`,
// estoque juntado dos depósitos), auditoria e versões, uso e limite do plano. O formulário grava em centavos. O estoque
// é o v2 de verdade, ligado como o `app/` liga (a porta `paraOCatalogo`).
import { describe, expect, it } from 'vitest';

import {
  COLECAO_DE_DEPOSITOS,
  COLECAO_DE_ESTOQUES,
  COLECAO_DE_MOVIMENTOS,
  DOCUMENTO_DO_ESTOQUE,
} from '@modulos/estoque/colecoes';
import { criarRepositoriosDoEstoqueV2 } from '@modulos/estoque/infra/repositoriosV2';
import { ESQUEMAS_DO_ESTOQUE } from '@modulos/estoque/modulo.esquemas';
import { centavos } from '@plataforma/dominio/dinheiro';
import { erroApp, falha } from '@plataforma/dominio/erros';
import { ESQUEMAS_DA_PLATAFORMA } from '@plataforma/modulo.esquemas';
import {
  criarContextoV2EmMemoria,
  DA_EMPRESA,
  errosDosEsquemas,
  primeiraLista,
  valoresDe,
} from '../suporte/contextoV2';
import {
  CATEGORIAS,
  COLECAO_DE_CATEGORIAS,
  COLECAO_DE_COLECOES,
  COLECAO_DE_CUSTOS,
  COLECAO_DE_FOTOS,
  COLECAO_DE_PRODUTOS,
  COLECOES,
  CUSTOS_DOS_PRODUTOS,
  FOTOS_DOS_PRODUTOS,
  PRODUTOS,
} from '@modulos/catalogo/colecoes';
import { ESQUEMAS_DO_CATALOGO } from '@modulos/catalogo/modulo.esquemas';
import { criarRepositoriosDoCatalogoV2, type OpcoesDoCatalogoV2 } from '@modulos/catalogo/infra/repositoriosV2';
import { classificacoesEmOrdem, produtosEmOrdem } from '@modulos/catalogo/ui/produtos/produtoDaTela';

const WEBP_1X1 = 'data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA=';
const PNG_1X1 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
/** Um PNG 600 × 600 grande demais para a miniatura (só o cabeçalho importa para as medidas). */
const PNG_GRANDE = `data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAlgAAAJY${'A'.repeat(20_000)}`;

const ok = <T>(r: { ok: true; valor: T } | { ok: false; erro: { codigo: string } }): T => {
  if (!r.ok) throw new Error(r.erro.codigo);
  return r.valor;
};

async function preparar(plano: Readonly<Record<string, number | null>> = {}, opcoes: { veCusto?: boolean } = {}) {
  const tudo = criarContextoV2EmMemoria(
    [
      COLECAO_DE_CATEGORIAS,
      COLECAO_DE_COLECOES,
      COLECAO_DE_PRODUTOS,
      COLECAO_DE_CUSTOS,
      COLECAO_DE_FOTOS,
      COLECAO_DE_DEPOSITOS,
      COLECAO_DE_ESTOQUES,
      COLECAO_DE_MOVIMENTOS,
      DOCUMENTO_DO_ESTOQUE,
    ],
    { plano },
  );
  const estoque = criarRepositoriosDoEstoqueV2(tudo.ctx);
  const deposito = ok(await estoque.depositos.criar({ nome: 'Loja', descricao: '', padrao: true })).id;
  const op: OpcoesDoCatalogoV2 = { estoque: estoque.paraOCatalogo, ...opcoes };
  return { ...tudo, estoque, deposito, catalogo: criarRepositoriosDoCatalogoV2(tudo.ctx, op) };
}

const formulario = {
  nome: 'Camiseta Ação',
  precoCentavos: centavos(1250),
  custoCentavos: centavos(400),
  categoriaId: 'c1',
  colecaoId: 'col1',
  ativo: true,
  fotoUrl: WEBP_1X1,
  estoqueInicial: 5,
};
/** O formulário com o preço e o custo novos. */
const editado = { ...formulario, precoCentavos: centavos(1500), custoCentavos: centavos(500) };

/** Os documentos gravados nos esquemas dos manifestos (catálogo, estoque e plataforma). */
const errosDoBanco = (banco: { caminhos(): string[]; ler(c: string): unknown }) => {
  const versoes = { v: { esquema: ESQUEMAS_DO_CATALOGO[PRODUTOS]!.esquemaDaVersao! } };
  return errosDosEsquemas(banco, [
    [/\/Produtos\/[^/]+\/Versoes\//, versoes, 'v'],
    [`${DA_EMPRESA}/Produtos/`, ESQUEMAS_DO_CATALOGO, PRODUTOS],
    [`${DA_EMPRESA}/ProdutosCustos/`, ESQUEMAS_DO_CATALOGO, CUSTOS_DOS_PRODUTOS],
    [`${DA_EMPRESA}/FotosProdutos/`, ESQUEMAS_DO_CATALOGO, FOTOS_DOS_PRODUTOS],
    [`${DA_EMPRESA}/Categorias/`, ESQUEMAS_DO_CATALOGO, CATEGORIAS],
    [`${DA_EMPRESA}/Colecoes/`, ESQUEMAS_DO_CATALOGO, COLECOES],
    [`${DA_EMPRESA}/Estoques/`, ESQUEMAS_DO_ESTOQUE, 'empresa/Estoques'],
    [`${DA_EMPRESA}/MovimentosEstoque/`, ESQUEMAS_DO_ESTOQUE, 'empresa/MovimentosEstoque'],
    [`${DA_EMPRESA}/Auditoria/`, ESQUEMAS_DA_PLATAFORMA, 'empresa/Auditoria'],
    [`${DA_EMPRESA}/Uso/atual`, ESQUEMAS_DA_PLATAFORMA, 'empresa/Uso/atual'],
  ]);
};

const auditoriasDe = (banco: { caminhos(): string[] }, id: string) =>
  banco
    .caminhos()
    .filter((c) => c.startsWith(`${DA_EMPRESA}/Auditoria/`) && c.includes(`-${id}-`))
    .map((c) => c.split('/').pop())
    .sort();

/**
 * A lista que a tela recebe (F13-T01, F13-T02): os produtos e os saldos são coleções da sessão, cada uma com o seu
 * listener, e a tela junta o saldo à entidade (`produtosEmOrdem`).
 */
const telaDosProdutos = async ({
  catalogo,
  estoque,
}: Pick<Awaited<ReturnType<typeof preparar>>, 'catalogo' | 'estoque'>) =>
  produtosEmOrdem(
    await primeiraLista(valoresDe(catalogo.produtos.ouvir)),
    await primeiraLista(valoresDe(estoque.saldos.ouvir)),
  );

describe('catálogo v2: produtos', () => {
  it('cria o produto simples com a variante única, o custo, a foto, o estoque inicial, a auditoria e o uso', async () => {
    const { banco, catalogo, deposito } = await preparar();
    const { id } = ok(await catalogo.produtos.criar(formulario));
    expect(banco.ler(`${DA_EMPRESA}/Produtos/${id}`)).toMatchObject({
      nome: 'Camiseta Ação',
      nomeBusca: 'camiseta acao',
      tipo: 'simples',
      precoCentavos: 1250,
      categoriaId: 'c1',
      colecaoId: 'col1',
      variantes: [{ id, unidade: 'un', casasDecimais: 0, precoCentavos: null, controlaLote: false, ativo: true }],
      miniatura: WEBP_1X1,
      temFoto: true,
      versao: 1,
    });
    expect(banco.ler(`${DA_EMPRESA}/Produtos/${id}`)).not.toHaveProperty('precoCusto');
    expect(banco.ler(`${DA_EMPRESA}/Produtos/${id}/Versoes/1`)).toMatchObject({ precoCentavos: 1250, versao: 1 });
    expect(banco.ler(`${DA_EMPRESA}/ProdutosCustos/${id}`)).toMatchObject({
      porVariante: { [id]: { custoCentavos: 400, historico: [{ custoCentavos: 400 }] } },
    });
    expect(banco.ler(`${DA_EMPRESA}/FotosProdutos/${id}`)).toMatchObject({
      dataUrl: WEBP_1X1,
      bytes: 44,
      largura: 1,
      altura: 1,
    });
    expect(banco.ler(`${DA_EMPRESA}/Estoques/${deposito}`)?.['porVariante']).toEqual({ [id]: 5 });
    expect(banco.ler(`${DA_EMPRESA}/Uso/atual`)).toMatchObject({ produtos: 1, fotos: 1, depositos: 1 });
    expect(auditoriasDe(banco, id)).toEqual([`FotoProduto-${id}-1`, `Produto-${id}-1`, `ProdutoCusto-${id}-1`]);
    expect(errosDoBanco(banco)).toEqual([]);
  });

  it('a tela recebe a entidade com os mesmos dados, em centavos, e o total somado dos depósitos (A2)', async () => {
    const { catalogo, deposito, estoque } = await preparar();
    const { id } = ok(await catalogo.produtos.criar(formulario));
    const antigo = { ...formulario, nome: 'Antigo', fotoUrl: '', estoqueInicial: 0 };
    const removido = ok(await catalogo.produtos.criar(antigo));
    ok(await catalogo.produtos.excluir(removido.id));
    const lista = await telaDosProdutos({ catalogo, estoque });
    expect(lista).toMatchObject([
      {
        id,
        nome: 'Camiseta Ação',
        precoCentavos: 1250,
        custoCentavos: 400,
        categoriaId: 'c1',
        colecaoId: 'col1',
        ativo: true,
        fotoUrl: WEBP_1X1,
        estoque: 5,
        estoquePorDeposito: { [deposito]: 5 },
      },
    ]);
    expect(await primeiraLista(valoresDe(catalogo.produtos.ouvir))).toHaveLength(2);

    const outros = await preparar({}, { veCusto: false });
    ok(await outros.catalogo.produtos.criar({ ...formulario, fotoUrl: PNG_GRANDE, categoriaId: '', colecaoId: '' }));
    const [semCusto] = await telaDosProdutos(outros);
    expect(semCusto).toMatchObject({
      custoCentavos: null,
      fotoUrl: null,
      temFoto: true,
      categoriaId: null,
      colecaoId: null,
    });
  });

  it('edita: versão nova, custo com histórico, foto mantida e não altera o estoque ao editar (F7-T08, A4)', async () => {
    const { banco, catalogo, deposito, estoque, relogio } = await preparar();
    const { id } = ok(await catalogo.produtos.criar(formulario));
    const [naTela] = await telaDosProdutos({ catalogo, estoque });
    // F13-T04: as lojas em que o produto está disponível não estão no formulário; a edição as mantém.
    const doc = `${DA_EMPRESA}/Produtos/${id}`;
    banco.semear(doc, { ...banco.ler(doc), disponivelEm: ['l2'] });
    relogio.avancar(60_000);
    ok(
      await catalogo.produtos.atualizar(
        id,
        { ...editado, fotoUrl: naTela?.fotoUrl ?? '', estoqueInicial: 8 },
        naTela ?? null,
      ),
    );
    expect(banco.ler(doc)).toMatchObject({ precoCentavos: 1500, versao: 2, disponivelEm: ['l2'] });
    expect(banco.ler(`${DA_EMPRESA}/Produtos/${id}/Versoes/2`)).toMatchObject({ precoCentavos: 1500, versao: 2 });
    expect(banco.ler(`${DA_EMPRESA}/Auditoria/Produto-${id}-2`)).toMatchObject({
      acao: 'mudarPreco',
      alteracoes: { precoCentavos: { antes: 1250, depois: 1500 } },
    });
    const custo = banco.ler(`${DA_EMPRESA}/ProdutosCustos/${id}`) as Record<string, Record<string, unknown>>;
    expect(custo['porVariante']?.[id]).toMatchObject({
      custoCentavos: 500,
      historico: [{ custoCentavos: 400 }, { custoCentavos: 500 }],
    });
    expect(banco.ler(`${DA_EMPRESA}/FotosProdutos/${id}`)).toMatchObject({ versao: 1 });
    expect(banco.ler(`${DA_EMPRESA}/Estoques/${deposito}`)?.['porVariante']).toEqual({ [id]: 5 });

    // O mesmo custo não grava de novo; o estoque segue inalterado pelo formulário de edição.
    ok(await catalogo.produtos.atualizar(id, { ...editado, estoqueInicial: 99 }));
    expect(banco.ler(`${DA_EMPRESA}/ProdutosCustos/${id}`)).toMatchObject({ versao: 2 });
    expect(banco.ler(`${DA_EMPRESA}/Produtos/${id}`)).toMatchObject({ versao: 3 });
    expect(banco.ler(`${DA_EMPRESA}/Estoques/${deposito}`)?.['porVariante']).toEqual({ [id]: 5 });

    ok(await catalogo.produtos.alternarAtivo(id, true));
    expect(banco.ler(`${DA_EMPRESA}/Produtos/${id}`)).toMatchObject({ ativo: false, versao: 4 });
    expect(errosDoBanco(banco)).toEqual([]);
  });

  // F11-T07.c (AF-10): o formulário guarda a versão que abriu; o que outro aparelho gravou depois recusa a edição.
  it('edição de um formulário desatualizado: concorrencia.conflito, sem gravar; a foto muda só pelo formulário', async () => {
    const { banco, catalogo, estoque } = await preparar();
    const { id } = ok(await catalogo.produtos.criar(formulario));
    const [aberto] = await telaDosProdutos({ catalogo, estoque });
    expect(aberto).toMatchObject({ versao: 1, fotoUrl: WEBP_1X1 });
    ok(await catalogo.produtos.atualizar(id, { ...formulario, nome: 'Outro aparelho' }, aberto ?? null));
    const desatualizada = await catalogo.produtos.atualizar(id, { ...formulario, nome: 'Velho' }, aberto ?? null);
    expect(desatualizada).toMatchObject({
      ok: false,
      erro: { codigo: 'concorrencia.conflito', detalhes: { versaoEsperada: 1, versaoAtual: 2 } },
    });
    expect(banco.ler(`${DA_EMPRESA}/Produtos/${id}`)).toMatchObject({ nome: 'Outro aparelho', versao: 2 });

    // Com o formulário em dia, a edição grava, e a foto que ele não mudou fica como estava.
    const [emDia] = await telaDosProdutos({ catalogo, estoque });
    ok(await catalogo.produtos.atualizar(id, { ...formulario, nome: 'Novo', fotoUrl: WEBP_1X1 }, emDia ?? null));
    expect(banco.ler(`${DA_EMPRESA}/FotosProdutos/${id}`)).toMatchObject({ versao: 1, excluido: false });
    expect(banco.ler(`${DA_EMPRESA}/Produtos/${id}`)).toMatchObject({ nome: 'Novo', versao: 3 });
  });

  it('troca e remove a foto (em transação), contando o uso; a foto grande fica sem miniatura', async () => {
    const { banco, catalogo } = await preparar();
    const { id } = ok(await catalogo.produtos.criar({ ...formulario, fotoUrl: '' }));
    expect(banco.ler(`${DA_EMPRESA}/FotosProdutos/${id}`)).toBeNull();
    ok(await catalogo.produtos.atualizar(id, { ...formulario, fotoUrl: PNG_GRANDE }));
    expect(banco.ler(`${DA_EMPRESA}/Produtos/${id}`)).toMatchObject({ miniatura: null, temFoto: true });
    expect(banco.ler(`${DA_EMPRESA}/FotosProdutos/${id}`)).toMatchObject({ largura: 600, altura: 600, versao: 1 });
    expect(await catalogo.produtos.lerFoto(id)).toBe(PNG_GRANDE);

    ok(await catalogo.produtos.atualizar(id, { ...formulario, fotoUrl: PNG_1X1 }));
    expect(banco.ler(`${DA_EMPRESA}/FotosProdutos/${id}`)).toMatchObject({ dataUrl: PNG_1X1, versao: 2 });
    expect(banco.ler(`${DA_EMPRESA}/Uso/atual`)).toMatchObject({ fotos: 1 });

    ok(await catalogo.produtos.atualizar(id, { ...formulario, fotoUrl: '' }));
    expect(banco.ler(`${DA_EMPRESA}/Produtos/${id}`)).toMatchObject({ miniatura: null, temFoto: false });
    expect(banco.ler(`${DA_EMPRESA}/FotosProdutos/${id}`)).toMatchObject({ excluido: true, versao: 3 });
    expect(banco.ler(`${DA_EMPRESA}/Uso/atual`)).toMatchObject({ fotos: 0 });
    expect(await catalogo.produtos.lerFoto(id)).toBeNull();

    ok(await catalogo.produtos.atualizar(id, { ...formulario, fotoUrl: WEBP_1X1 }));
    expect(banco.ler(`${DA_EMPRESA}/FotosProdutos/${id}`)).toMatchObject({ excluido: false, versao: 4 });
    expect(banco.ler(`${DA_EMPRESA}/Uso/atual`)).toMatchObject({ fotos: 1 });
    expect(await catalogo.produtos.atualizar(id, { ...formulario, fotoUrl: 'https://x.test/a.jpg' })).toMatchObject({
      ok: false,
      erro: { codigo: 'catalogo.fotoInvalida' },
    });
    expect(errosDoBanco(banco)).toEqual([]);
  });

  it('o limite do plano nega o produto e a foto acima dele (DoD-28); excluir devolve o uso e restaurar confere', async () => {
    const { banco, catalogo } = await preparar({ produtos: 1, fotos: 0 });
    expect(await catalogo.produtos.criar(formulario)).toMatchObject({
      ok: false,
      erro: { codigo: 'limite.excedido', detalhes: { recurso: 'fotos' } },
    });
    const a = ok(await catalogo.produtos.criar({ ...formulario, fotoUrl: '' }));
    const antes = banco.caminhos();
    expect(await catalogo.produtos.criar({ ...formulario, fotoUrl: '' })).toMatchObject({
      ok: false,
      erro: { codigo: 'limite.excedido', detalhes: { recurso: 'produtos', limite: 1, uso: 1 } },
    });
    expect(await catalogo.produtos.atualizar(a.id, { ...formulario, fotoUrl: WEBP_1X1 })).toMatchObject({
      ok: false,
      erro: { codigo: 'limite.excedido' },
    });
    expect(banco.caminhos()).toEqual(antes);

    ok(await catalogo.produtos.excluir(a.id));
    ok(await catalogo.produtos.excluir(a.id));
    expect(banco.ler(`${DA_EMPRESA}/Uso/atual`)).toMatchObject({ produtos: 0 });
    const b = ok(await catalogo.produtos.criar({ ...formulario, fotoUrl: '' }));
    expect(await catalogo.produtos.restaurar(a.id)).toMatchObject({ ok: false, erro: { codigo: 'limite.excedido' } });
    ok(await catalogo.produtos.excluir(b.id));
    ok(await catalogo.produtos.restaurar(a.id));
    ok(await catalogo.produtos.restaurar(a.id));
    expect(banco.ler(`${DA_EMPRESA}/Uso/atual`)).toMatchObject({ produtos: 1 });
    expect(await catalogo.produtos.restaurar('nao-existe')).toMatchObject({
      ok: false,
      erro: { codigo: 'documento.inexistente' },
    });
    expect(await catalogo.produtos.atualizar('nao-existe', formulario)).toMatchObject({
      ok: false,
      erro: { codigo: 'documento.inexistente' },
    });
    expect(errosDoBanco(banco)).toEqual([]);
  });

  it('estoque do formulário sem depósito padrão ou fracionado: nada é gravado', async () => {
    const { banco, catalogo, ctx } = await preparar();
    const semPadrao = criarRepositoriosDoCatalogoV2(ctx, {
      estoque: {
        prepararAcerto: () => Promise.resolve(falha(erroApp('estoque.semDeposito'))),
      },
    });
    const antes = banco.caminhos();
    expect(await semPadrao.produtos.criar(formulario)).toMatchObject({
      ok: false,
      erro: { codigo: 'estoque.semDeposito' },
    });
    expect(await catalogo.produtos.criar({ ...formulario, estoqueInicial: 1.5 })).toMatchObject({
      ok: false,
      erro: { codigo: 'catalogo.estoqueInvalido' },
    });
    expect(banco.caminhos()).toEqual(antes);
  });

  it('o código novo recebe as entidades do domínio', async () => {
    const { catalogo } = await preparar();
    const { id } = ok(await catalogo.produtos.criar({ ...formulario, categoriaId: '' }));
    const estados: unknown[] = [];
    const parar = catalogo.produtos.ouvir((e) => estados.push(e));
    await new Promise((r) => setTimeout(r, 0));
    parar();
    expect(estados).toEqual([
      { situacao: 'carregando' },
      {
        situacao: 'pronto',
        valor: [
          {
            id,
            nome: 'Camiseta Ação',
            precoCentavos: 1250,
            categoriaId: null,
            colecaoId: 'col1',
            ativo: true,
            excluido: false,
            fotoUrl: WEBP_1X1,
            // F13-T01: o que a tela de hoje usa do produto também está na entidade (o custo para quem o vê, D-29).
            temFoto: true,
            versao: 1,
            varianteIds: [id],
            custoCentavos: 400,
          },
        ],
      },
    ]);
  });
});

describe('catálogo v2: categorias e coleções', () => {
  it('criam, renomeiam e excluem com auditoria; a tela recebe as não excluídas em ordem', async () => {
    const { banco, catalogo } = await preparar();
    const c = ok(await catalogo.categorias.criar('Blusas'));
    ok(await catalogo.categorias.criar('acessórios'));
    ok(await catalogo.categorias.renomear(c.id, 'Blusas Ação'));
    const col = ok(await catalogo.colecoes.criar('Verão'));
    ok(await catalogo.colecoes.excluir(col.id));
    expect(banco.ler(`${DA_EMPRESA}/Categorias/${c.id}`)).toMatchObject({ nomeBusca: 'blusas acao', versao: 2 });
    expect(banco.ler(`${DA_EMPRESA}/Auditoria/Categoria-${c.id}-2`)).toMatchObject({
      acao: 'renomear',
      lojaId: null,
      alteracoes: { nome: { antes: 'Blusas', depois: 'Blusas Ação' } },
    });
    expect(banco.ler(`${DA_EMPRESA}/Auditoria/Colecao-${col.id}-2`)).toMatchObject({ acao: 'excluir' });
    const categorias = classificacoesEmOrdem(await primeiraLista(valoresDe(catalogo.categorias.ouvir)));
    expect(categorias.map((x) => x.nome)).toEqual(['acessórios', 'Blusas Ação']);
    const colecoes = classificacoesEmOrdem(await primeiraLista(valoresDe(catalogo.colecoes.ouvir)));
    expect(colecoes).toEqual([]);
    const estados: unknown[] = [];
    const parar = catalogo.colecoes.ouvir((e) => estados.push(e));
    await new Promise((r) => setTimeout(r, 0));
    parar();
    expect(estados[1]).toEqual({ situacao: 'pronto', valor: [{ id: col.id, nome: 'Verão', excluido: true }] });
    expect(errosDoBanco(banco)).toEqual([]);
  });
});
