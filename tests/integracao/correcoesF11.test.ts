// Correções da Fase 11 no emulador, com `firestore.rules` v2 (D-85): cada caso reproduz um achado da auditoria
// (`08-auditoria-de-conformidade.md`) que falhava antes da correção. Dados sintéticos.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { EMPRESA, LOJA, criarAparelho, esperarAviso, limparEmulador, metaV2, type Aparelho } from './suporte';

let a: Aparelho;
beforeAll(() => {
  a = criarAparelho();
});
afterAll(async () => {
  await a.encerrar();
});

const WEBP_1X1 = 'data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA=';

const produtoV2 = (id: string, nome: string, precoCentavos: number) => ({
  ...metaV2(),
  nome,
  nomeBusca: nome.toLowerCase(),
  tipo: 'simples',
  controlaEstoque: true,
  precoCentavos,
  categoriaId: null,
  colecaoId: null,
  disponivelEm: null,
  canais: ['pdv'],
  opcoes: [],
  variantes: [
    {
      id,
      atributos: {},
      sku: null,
      codigoBarras: null,
      precoCentavos: null,
      unidade: 'un',
      casasDecimais: 0,
      controlaLote: false,
      ativo: true,
    },
  ],
  componentes: [],
  ativo: true,
  miniatura: null,
  temFoto: false,
});

const usoAtual = (uso: Record<string, number>) => ({
  atualizadoEm: new Date(),
  ultimaOperacao: 'semente',
  schemaVersao: 2,
  lojas: 1,
  produtos: 0,
  depositos: 0,
  membros: 1,
  fotos: 0,
  ...uso,
});

beforeEach(async () => {
  await a.comRede();
  await limparEmulador();
});

describe('F11-T01 · recriar depois de excluir (AF-01, D-87)', () => {
  const REGRA = {
    eventoId: 'o1',
    eventoNome: 'Feira',
    origemId: 'o1',
    origemNome: 'Feira',
    nomeRegra: 'Regra - Feira',
    ativo: true,
    comissaoPadrao: null,
    descontoPadrao: null,
    precosPorCategoria: {},
    precosPorColecao: {},
    precosPorProduto: { p1: 9.9 },
  };

  it('excluir e recriar a regra de preço da mesma origem grava sobre a excluída', async () => {
    await a.semear(`${LOJA}/Origens/o1`, { ...metaV2(), nome: 'Feira' });
    const regras = a.sessao.repositorios.regras;
    expect(await regras.criar(REGRA)).toEqual({ ok: true, valor: { id: 'o1' } });
    await esperarAviso(regras.ouvirParaTelaV1, (l) => l.some((r) => r.id === 'o1'));
    expect(await regras.excluir('o1')).toEqual({ ok: true, valor: undefined });
    await esperarAviso(regras.ouvirParaTelaV1, (l) => !l.some((r) => r.id === 'o1'));

    const recriada = await regras.criar({ ...REGRA, nomeRegra: 'Feira 2', precosPorProduto: { p1: 8 } });
    expect(recriada).toEqual({ ok: true, valor: { id: 'o1' } });
    expect(await a.ler(`${LOJA}/RegrasPreco/o1`)).toMatchObject({
      versao: 3,
      nome: 'Feira 2',
      excluido: false,
      excluidoEm: null,
      precosPorProdutoCentavos: { p1: 800 },
    });
    expect(await a.ler(`${EMPRESA}/Auditoria/RegraPreco-o1-3`)).toMatchObject({ acao: 'restaurar' });
  });

  it('remover e reanexar a foto do produto restaura a foto e consome o limite de novo', async () => {
    await a.semear(`${EMPRESA}/Produtos/p1`, produtoV2('p1', 'Botton', 500));
    await a.semear(`${EMPRESA}/Uso/atual`, usoAtual({ produtos: 1 }));
    const produtos = a.sessao.repositorios.produtos;
    const formulario = (fotoUrl: string) => ({
      nome: 'Botton',
      preco: 5,
      precoCusto: 0,
      categoriaId: '',
      colecaoId: '',
      ativo: true,
      fotoUrl,
      estoque: 0,
    });
    const comFoto = (l: readonly Record<string, unknown>[]) => l.find((p) => p['id'] === 'p1')?.['temFoto'] === true;
    await esperarAviso(produtos.ouvirParaTelaV1, (l) => l.some((p) => p['id'] === 'p1'));

    expect(await produtos.atualizar('p1', formulario(WEBP_1X1))).toEqual({ ok: true, valor: undefined });
    await esperarAviso(produtos.ouvirParaTelaV1, comFoto);
    expect(await produtos.atualizar('p1', formulario(''))).toEqual({ ok: true, valor: undefined });
    await esperarAviso(produtos.ouvirParaTelaV1, (l) => !comFoto(l));
    expect(await a.ler(`${EMPRESA}/FotosProdutos/p1`)).toMatchObject({ excluido: true });

    expect(await produtos.atualizar('p1', formulario(WEBP_1X1))).toEqual({ ok: true, valor: undefined });
    expect(await a.ler(`${EMPRESA}/FotosProdutos/p1`)).toMatchObject({
      versao: 3,
      dataUrl: WEBP_1X1,
      excluido: false,
      excluidoEm: null,
    });
    expect(await a.ler(`${EMPRESA}/Uso/atual`)).toMatchObject({ fotos: 1 });
  });
});
