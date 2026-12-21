// Liga o histórico de edição v2 às versões históricas (`Versoes/{n}`) da época da venda e ao depósito atual da
// origem (F7-T04; D-15, D-73, D-75; §5.7). Montado no `app/`, sem que os módulos se importem entre si na infra.
import type { FonteDeEdicaoV2, ProdutoParaEdicaoV2 } from '@modulos/vendas/publico/ui';
import { dataDoInstante } from '@plataforma/dominio/datas';
import type { ObjetoDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import type { ComposicaoDaSessao } from '../composicao';

interface RefVersionada {
  readonly id?: unknown;
  readonly versao?: unknown;
}

export function fonteDaEdicaoV2(sessao: ComposicaoDaSessao): FonteDeEdicaoV2 {
  const { regras, promocoes, formas, produtos, origens, depositos } = sessao.repositorios;
  return {
    async carregarContexto(venda: ObjetoDeTelaV1) {
      const em = dataDoInstante(venda['registradaEm'] ?? venda['criadoEm']) ?? new Date();
      const cp = venda['contextoPreco'] as {
        readonly regra?: RefVersionada | null;
        readonly promocoes?: readonly RefVersionada[];
        readonly pagamentos?: RefVersionada | null;
      } | null;
      const itens = Array.isArray(venda['itens']) ? (venda['itens'] as Readonly<Record<string, unknown>>[]) : [];
      const idsProdutos = [...new Set(itens.map((i) => String(i['produtoId'] ?? '')).filter(Boolean))];
      const prodsLidos = await Promise.all(idsProdutos.map((id) => produtos.lerVigenteEm(id, em)));
      const produtosPorId = new Map<string, ProdutoParaEdicaoV2>();
      prodsLidos.forEach((p, idx) => {
        if (p) produtosPorId.set(idsProdutos[idx]!, p);
      });

      const origemId = String(venda['origemId'] ?? venda['eventoId'] ?? '');
      if (!cp || venda['legado'] === true) {
        const [regra, pagamentos] = await Promise.all([
          origemId ? regras.lerVigenteEm(origemId, em) : Promise.resolve(null),
          formas.lerVigenteEm(em),
        ]);
        return { regra, promocoes: [], pagamentos, produtosPorId, semContextoHistorico: true };
      }

      const [regra, promos, pagamentos] = await Promise.all([
        cp.regra?.id && typeof cp.regra.versao === 'number'
          ? regras.lerVersao(String(cp.regra.id), cp.regra.versao)
          : origemId
            ? regras.lerVigenteEm(origemId, em)
            : Promise.resolve(null),
        Promise.all(
          (cp.promocoes ?? []).map((p) =>
            p.id && typeof p.versao === 'number' ? promocoes.lerVersao(String(p.id), p.versao) : Promise.resolve(null),
          ),
        ),
        cp.pagamentos && typeof cp.pagamentos.versao === 'number'
          ? formas.lerVersao(cp.pagamentos.versao)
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
    carregarRegraVigente: (origemId, em) => regras.lerVigenteComVersaoEm(origemId, em),
    lerDepositoDaOrigem: async (origemId) => (await origens.lerDeposito(origemId)) ?? (await depositos.lerPadrao()),
    carregarProdutoVigente: (produtoId, em) => produtos.lerVigenteEm(produtoId, em),
  };
}
