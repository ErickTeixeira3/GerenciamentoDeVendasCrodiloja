// A venda lê os outros módulos só pelas portas (F14-T07.a; D-104, AF-33, AF-53). Só as coleções das vendas e o
// contador do estoque estão declarados: uma leitura direta de `Produtos`, `Categorias`, `RegrasPreco`, `Promocoes`,
// `Configuracoes/formasPagamento`, `Depositos` ou `ProdutosCustos` falharia. O que as portas dão vai para a venda
// gravada (versão e unidade do produto, nomes, `contextoPreco`, nome do depósito) e para o custo do histórico.
import { describe, expect, it } from 'vitest';

import { COLECAO_DE_ESTOQUES, ESTOQUES } from '@modulos/estoque/colecoes';
import { COLECAO_DE_CUSTOS_DAS_VENDAS, COLECAO_DE_VENDAS } from '@modulos/vendas/colecoes';
import { criarRegistroDeContribuidoresDoLoteV2 } from '@modulos/vendas/publico/aplicacao';
import { TODAS_AS_ORIGENS } from '@modulos/vendas/publico/dominio';
import { criarRepositoriosDeVendasV2 } from '@modulos/vendas/publico/infra';
import { centavos } from '@plataforma/dominio/dinheiro';
import { criarRegistroDeAssinantes } from '@plataforma/eventos/registros';
import { criarContadoresV2 } from '@plataforma/infra/repositorioBaseV2';
import { criarContextoV2EmMemoria, DA_EMPRESA, DA_LOJA } from '../suporte/contextoV2';
import { pct, regraDeTeste } from '../suporte/entidades';
import { REGISTROS } from '../suporte/registros';
import { vendaDoPdvDeTeste } from '../suporte/vendaDoPdv';

function sessaoSoComAsPortas() {
  const { banco, ctx } = criarContextoV2EmMemoria([
    COLECAO_DE_VENDAS,
    COLECAO_DE_CUSTOS_DAS_VENDAS,
    COLECAO_DE_ESTOQUES,
  ]);
  const produtosPedidos: string[][] = [];
  const vendas = criarRepositoriosDeVendasV2(ctx, {
    tipos: REGISTROS.tiposDeProduto,
    politicas: REGISTROS.politicasDeLote,
    status: REGISTROS.statusDaVenda,
    estoque: {
      estoques: criarContadoresV2(ESTOQUES),
      depositoPadrao: () => Promise.resolve('dep-1'),
      nomeDoDeposito: (id) => Promise.resolve(id === 'dep-1' ? 'Loja' : null),
    },
    catalogo: {
      nomesDasCategorias: () => Promise.resolve(new Map([['c1', 'Camisetas']])),
      nomesDasColecoes: () => Promise.resolve(new Map([['col1', 'Verão']])),
      produtosDasLinhas: (ids) => {
        produtosPedidos.push([...ids]);
        const camiseta = { versao: 3, tipo: 'simples', unidade: 'un', controlaEstoque: true, componentes: [] };
        return Promise.resolve(new Map(ids.filter((id) => id === 'p1').map((id) => [id, camiseta] as const)));
      },
      custosDosProdutos: () =>
        Promise.resolve(new Map([['p1', new Map([['p1', { custoCentavos: centavos(2000), historico: [] }]])]])),
    },
    precificacao: { versaoDaRegra: () => Promise.resolve(4) },
    promocoes: { promocoesAtivas: () => Promise.resolve([{ id: 'pr1', versao: 2 }]) },
    pagamentos: { versaoDasFormas: () => Promise.resolve(5) },
    autorNome: () => 'Maria',
    fusoHorario: 'America/Sao_Paulo',
    veCusto: true,
    contribuidores: criarRegistroDeContribuidoresDoLoteV2(),
    assinantes: criarRegistroDeAssinantes(),
    aoFalharAssinante: (erro) => {
      throw erro;
    },
  });
  return { banco, vendas, produtosPedidos };
}

describe('vendas pelas portas dos outros módulos (F14-T07.a, D-104)', () => {
  it('registra com o que as portas dão, sem ler as coleções dos outros módulos, e o histórico usa o custo do catálogo', async () => {
    const { banco, vendas, produtosPedidos } = sessaoSoComAsPortas();
    const registro = await vendas.casosDeUso.registrar(
      vendaDoPdvDeTeste({
        origem: { id: 'o1', nome: 'Feira' },
        regra: regraDeTeste('o1', { nome: 'Regra Feira', comissao: pct(10) }),
        linhas: [
          {
            produtoId: 'p1',
            nome: 'Camiseta',
            quantidade: 2,
            precoCentavos: 5000,
            categoriaId: 'c1',
            colecaoId: 'col1',
          },
          { produtoId: 'p2', nome: 'Fora do cache', quantidade: 1, precoCentavos: 1000 },
        ],
      }),
    );
    if (!registro.ok) throw new Error(registro.erro.codigo);
    expect(produtosPedidos).toEqual([['p1', 'p2']]);

    const gravada = banco.ler(`${DA_LOJA}/Vendas/${registro.valor.id}`);
    expect(gravada).toMatchObject({
      depositoId: 'dep-1',
      depositoNome: 'Loja',
      contextoPreco: {
        regra: { id: 'o1', versao: 4 },
        promocoes: [{ id: 'pr1', versao: 2 }],
        pagamentos: { versao: 5 },
      },
    });
    expect((gravada?.['itens'] as readonly unknown[] | undefined)?.[0]).toMatchObject({
      produtoVersao: 3,
      unidade: 'un',
      categoriaNome: 'Camisetas',
      colecaoNome: 'Verão',
    });
    // O produto que não está no cache: sem versão, simples, em unidades (como antes).
    expect((gravada?.['itens'] as readonly unknown[] | undefined)?.[1]).toMatchObject({
      produtoVersao: null,
      tipoProduto: 'simples',
      unidade: 'un',
    });
    expect(banco.ler(`${DA_EMPRESA}/Estoques/dep-1`)?.['porVariante']).toEqual({ p1: -2, p2: -1 });

    const pagina = await vendas.consultaPaginada.buscarPagina({
      origemId: TODAS_AS_ORIGENS,
      inicio: '',
      fim: '',
      categorias: [],
      colecoes: [],
    });
    expect(pagina.vendas[0]?.itens.map((i) => i.custoUnitarioCentavos)).toEqual([2000, 0]);
  });
});
