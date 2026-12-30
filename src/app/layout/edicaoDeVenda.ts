// Liga o histórico de edição v2 às versões históricas (`Versoes/{n}`) da época da venda e ao depósito atual da
// origem (F7-T04; D-15, D-73, D-75; §5.7). Montado no `app/`, sem que os módulos se importem entre si na infra.
// Desde a F13-T06 (AF-25), lê a `VendaListada` (a venda v2 gravada), e não o objeto no formato da tela de hoje. Desde a
// F15-T05.b (AF-60), só entra na edição o que valia na venda, inclusive o custo do produto incluído (D-29).
import type { FonteDeEdicaoV2, ProdutoParaEdicaoV2 } from '@modulos/vendas/publico/ui';
import type { ComposicaoDaSessao } from '../composicao';

export function fonteDaEdicaoV2(sessao: ComposicaoDaSessao): FonteDeEdicaoV2 {
  const { regras, promocoes, formas, produtos, origens, depositos, vendas } = sessao.repositorios;
  return {
    async carregarContexto(venda) {
      const em = venda.registradaEm;
      // O contexto gravado, lido com cuidado: vem do banco como está. Um `null` nele quer dizer que a venda não teve
      // regra ou configuração de formas (AF-60); só o que falta é procurado pela data.
      const cp = venda.contextoPreco;
      const idsProdutos = [...new Set(venda.itens.map((i) => i.produtoId).filter(Boolean))];
      const prodsLidos = await Promise.all(idsProdutos.map((id) => produtos.lerVigenteEm(id, em)));
      const produtosPorId = new Map<string, ProdutoParaEdicaoV2>();
      prodsLidos.forEach((p, idx) => {
        if (p) produtosPorId.set(idsProdutos[idx]!, p);
      });

      const origemId = venda.origemId;
      if (!cp || venda.legado) {
        const [regra, pagamentos] = await Promise.all([
          origemId ? regras.lerVigenteEm(origemId, em, true) : Promise.resolve(null),
          formas.lerVigenteEm(em),
        ]);
        return { regra, promocoes: [], pagamentos, produtosPorId, semContextoHistorico: true };
      }

      const [regra, promos, pagamentos] = await Promise.all([
        cp.regra?.id && typeof cp.regra.versao === 'number'
          ? regras.lerVersao(String(cp.regra.id), cp.regra.versao)
          : cp.regra !== null && origemId
            ? regras.lerVigenteEm(origemId, em)
            : Promise.resolve(null),
        Promise.all(
          (cp.promocoes ?? []).map((p) =>
            p.id && typeof p.versao === 'number' ? promocoes.lerVersao(String(p.id), p.versao) : Promise.resolve(null),
          ),
        ),
        cp.pagamentos && typeof cp.pagamentos.versao === 'number'
          ? formas.lerVersao(cp.pagamentos.versao)
          : cp.pagamentos === null
            ? Promise.resolve({})
            : formas.lerVigenteEm(em),
      ]);
      return {
        regra,
        promocoes: promos.filter((p): p is NonNullable<typeof p> => p !== null),
        pagamentos,
        produtosPorId,
        semContextoHistorico: false,
      };
    },
    carregarRegraVigente: (origemId, em, legado) => regras.lerVigenteComVersaoEm(origemId, em, legado),
    lerDepositoDaOrigem: async (origemId) => (await origens.lerDeposito(origemId)) ?? (await depositos.lerPadrao()),
    async carregarProdutoVigente(produtoId, em) {
      const produto = await produtos.lerVigenteEm(produtoId, em);
      return produto && { ...produto, custoUnitarioCentavos: await vendas.custoDoProdutoEm(produtoId, em) };
    },
  };
}
