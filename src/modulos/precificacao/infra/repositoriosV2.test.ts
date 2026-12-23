// Regras de preço v2 (F6-T02.d): id = origem (M4), versionada. Desde a F13-T04, a tela grava `DadosDaRegra`, em
// centavos e bp; a lista no formato de hoje fica para o PDV e o histórico.
import { describe, expect, it } from 'vitest';

import {
  criarContextoV2EmMemoria,
  DA_LOJA,
  erroDoEsquema,
  primeiraLista,
  valoresDe,
} from '../../../../tests/suporte/contextoV2';
import { dadosDaRegra, origemDeTeste, pct, reais } from '../../../../tests/suporte/entidades';
import { COLECAO_DE_REGRAS, REGRAS_DE_PRECO } from '../colecoes';
import { ESQUEMAS_DA_PRECIFICACAO } from '../modulo.esquemas';
import { regrasParaTelaV1 } from '../ui/listasDaTelaV1';
import { criarRepositoriosDaPrecificacaoV2 } from './repositoriosV2';

/** A mesma regra de antes (10% de comissão, R$ 12,50 na categoria e R$ 9,90 no produto), em centavos e bp. */
const REGRA_DA_TELA = dadosDaRegra('o1', {
  nome: 'Regra - Feira',
  comissao: pct(10),
  precosPorCategoria: { c1: 1250 },
  precosPorProduto: { p1: 990 },
});

function preparar() {
  const tudo = criarContextoV2EmMemoria([COLECAO_DE_REGRAS]);
  return { ...tudo, repos: criarRepositoriosDaPrecificacaoV2(tudo.ctx) };
}

/** A origem da regra, como a coleção da sessão a entrega (F13-T01: o nome da origem vem dela, não do repositório). */
const ORIGENS_DA_SESSAO = [origemDeTeste('o1', 'Feira')];

describe('regras de preço v2', () => {
  it('cria com o id da origem, em centavos e bp, com Versoes/1; a sessão recebe o mesmo que a tela enviou', async () => {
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
    expect(regras).toEqual([{ ...REGRA_DA_TELA, id: 'o1', origemNome: null, excluido: false }]);
    // O PDV e o histórico ainda leem o formato de hoje (até a F13-T06), com o nome da origem da sessão.
    const [regra] = regrasParaTelaV1(regras, ORIGENS_DA_SESSAO);
    expect(regra).toMatchObject({
      eventoId: 'o1',
      origemNome: 'Feira',
      nomeRegra: 'Regra - Feira',
      comissaoPadrao: { tipo: 'pct', valor: 10 },
      descontoPadrao: null,
      precosPorCategoria: { c1: 12.5 },
      precosPorProduto: { p1: 9.9 },
    });
  });

  it('segunda regra da mesma origem é recusada (M4); pausar, editar e excluir sobem a versão', async () => {
    const { banco, repos } = preparar();
    await repos.regras.criar(REGRA_DA_TELA);
    expect(await repos.regras.criar(REGRA_DA_TELA)).toMatchObject({ ok: false });
    await repos.regras.alternarAtivo('o1', true);
    await repos.regras.atualizar('o1', { ...REGRA_DA_TELA, descontoPadrao: reais(5) });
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
    const recriada = dadosDaRegra('o1', {
      nome: 'Feira 2',
      comissao: pct(10),
      precosPorCategoria: { c1: 1250 },
      precosPorProduto: { p1: 800 },
    });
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
