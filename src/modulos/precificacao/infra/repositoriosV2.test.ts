// Regras de preço v2 (F6-T02.d): id = origem (M4), versionada, e a tela com o formato de hoje.
import { describe, expect, it } from 'vitest';

import {
  criarContextoV2EmMemoria,
  DA_LOJA,
  erroDoEsquema,
  primeiraLista,
  valoresDe,
} from '../../../../tests/suporte/contextoV2';
import { COLECAO_DE_REGRAS, REGRAS_DE_PRECO } from '../colecoes';
import { ESQUEMAS_DA_PRECIFICACAO } from '../modulo.esquemas';
import { regrasParaTelaV1 } from '../ui/listasDaTelaV1';
import { criarRepositoriosDaPrecificacaoV2 } from './repositoriosV2';

const REGRA_DA_TELA = {
  eventoId: 'o1',
  eventoNome: 'Feira',
  origemId: 'o1',
  origemNome: 'Feira',
  nomeRegra: 'Regra - Feira',
  ativo: true,
  comissaoPadrao: { tipo: 'pct', valor: 10 },
  descontoPadrao: null,
  precosPorCategoria: { c1: 12.5 },
  precosPorColecao: {},
  precosPorProduto: { p1: 9.9 },
};

function preparar() {
  const tudo = criarContextoV2EmMemoria([COLECAO_DE_REGRAS]);
  return { ...tudo, repos: criarRepositoriosDaPrecificacaoV2(tudo.ctx) };
}

/** A origem da regra, como a coleção da sessão a entrega (F13-T01: o nome da origem vem dela, não do repositório). */
const ORIGENS_DA_SESSAO = [{ id: 'o1', nome: 'Feira', depositoId: null, excluido: false }] as const;

describe('regras de preço v2', () => {
  it('cria com o id da origem, em centavos e bp, com Versoes/1; a tela recebe o mesmo que enviou', async () => {
    const { banco, repos } = preparar();
    expect(await repos.regras.criar(REGRA_DA_TELA)).toEqual({ ok: true, valor: { id: 'o1' } });
    const gravada = banco.ler(`${DA_LOJA}/RegrasPreco/o1`);
    expect(gravada).toMatchObject({
      nome: 'Regra - Feira',
      comissao: { modo: 'percentual', bp: 1000 },
      descontoPadrao: null,
      precosPorCategoriaCentavos: { c1: 1250 },
      precosPorProdutoCentavos: { p1: 990 },
    });
    expect(erroDoEsquema(ESQUEMAS_DA_PRECIFICACAO, REGRAS_DE_PRECO, gravada)).toBeNull();
    expect(banco.ler(`${DA_LOJA}/RegrasPreco/o1/Versoes/1`)).toMatchObject({ nome: 'Regra - Feira' });
    const regras = await primeiraLista(valoresDe(repos.regras.ouvir));
    expect(regras).toMatchObject([{ id: 'o1', nome: 'Regra - Feira', ativo: true, excluido: false }]);
    const [regra] = regrasParaTelaV1(regras, ORIGENS_DA_SESSAO);
    expect(regra).toMatchObject({ id: 'o1', ...REGRA_DA_TELA });
  });

  it('segunda regra da mesma origem é recusada (M4); pausar, editar e excluir sobem a versão', async () => {
    const { banco, repos } = preparar();
    await repos.regras.criar(REGRA_DA_TELA);
    expect(await repos.regras.criar(REGRA_DA_TELA)).toMatchObject({ ok: false });
    await repos.regras.alternarAtivo('o1', true);
    await repos.regras.atualizar('o1', { ...REGRA_DA_TELA, descontoPadrao: { tipo: 'val', valor: 5 } });
    await repos.regras.excluir('o1');
    expect(banco.ler(`${DA_LOJA}/RegrasPreco/o1`)).toMatchObject({
      versao: 4,
      ativo: false,
      excluido: true,
      descontoPadrao: { modo: 'valor', centavos: 500 },
    });
    expect(banco.ler(`${DA_LOJA}/RegrasPreco/o1/Versoes/4`)).toMatchObject({ excluido: true });
  });

  it('F11-T01 (AF-01, D-87): recriar a regra de uma origem excluída restaura com o conteúdo novo', async () => {
    const { banco, repos } = preparar();
    await repos.regras.criar(REGRA_DA_TELA);
    await repos.regras.excluir('o1');
    const recriada = { ...REGRA_DA_TELA, nomeRegra: 'Feira 2', precosPorProduto: { p1: 8 } };
    expect(await repos.regras.criar(recriada)).toEqual({ ok: true, valor: { id: 'o1' } });
    const gravada = banco.ler(`${DA_LOJA}/RegrasPreco/o1`);
    expect(gravada).toMatchObject({
      versao: 3,
      nome: 'Feira 2',
      ativo: true,
      excluido: false,
      excluidoEm: null,
      excluidoPorUid: null,
      precosPorProdutoCentavos: { p1: 800 },
    });
    expect(erroDoEsquema(ESQUEMAS_DA_PRECIFICACAO, REGRAS_DE_PRECO, gravada)).toBeNull();
    expect(banco.ler(`${DA_LOJA}/RegrasPreco/o1/Versoes/3`)).toMatchObject({ nome: 'Feira 2', excluido: false });
  });
});
