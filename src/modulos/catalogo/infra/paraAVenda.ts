// O que a venda lê do catálogo (F14-T07.a; D-104, AF-53): a porta `CatalogoParaAVenda` de `vendas/aplicacao`,
// implementada aqui sobre o formato gravado do catálogo e ligada no `app/` (a infra não importa outro módulo, D-72: o
// tipo confere pela forma). Antes, a `vendas/infra` lia estes campos direto. Tudo vem do cache do aparelho, como o
// registro da venda sempre leu; só os custos, com o cache vazio, vêm do servidor (o histórico).
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { dataDoInstante } from '@plataforma/dominio/datas';
import { centavos } from '@plataforma/dominio/dinheiro';
import type { DocumentoLido, Leitor } from '@plataforma/infra/leitura';
import { CATEGORIAS, COLECOES, CUSTOS_DOS_PRODUTOS, PRODUTOS } from '../colecoes';
import type { ComponenteDoProduto } from '../dominio/tiposDeProduto';
import { custosPorVariante } from '../aplicacao/produtos';

/** O produto de uma linha da venda: a versão, o tipo, a unidade da 1ª variante e o que a baixa do estoque usa. */
export function produtoDaVendaDeV2(dados: Dados) {
  const variantes = Array.isArray(dados['variantes']) ? (dados['variantes'] as readonly Dados[]) : [];
  const unidade = variantes[0]?.['unidade'];
  return {
    versao: typeof dados['versao'] === 'number' ? dados['versao'] : null,
    tipo: typeof dados['tipo'] === 'string' ? dados['tipo'] : 'simples',
    unidade: typeof unidade === 'string' ? unidade : 'un',
    controlaEstoque: dados['controlaEstoque'] !== false,
    componentes: Array.isArray(dados['componentes']) ? (dados['componentes'] as readonly ComponenteDoProduto[]) : [],
  };
}

/** Os custos de um produto (`ProdutosCustos/{id}`), por variante: o de hoje e o histórico (só as entradas com data). */
export function custosDoProdutoDeV2(dados: Dados | null | undefined) {
  return new Map(
    Object.entries(custosPorVariante(dados)).map(([varianteId, custo]) => {
      const historico = Array.isArray(custo.historico) ? (custo.historico as readonly Dados[]) : [];
      return [
        varianteId,
        {
          custoCentavos: centavos(Number(custo.custoCentavos) || 0),
          historico: historico.flatMap((h) => {
            const desde = dataDoInstante(h['desde']);
            return desde ? [{ desde, custoCentavos: centavos(Number(h['custoCentavos']) || 0) }] : [];
          }),
        },
      ] as const;
    }),
  );
}

/** O nome gravado de cada documento, sem os espaços das pontas (id → nome). */
const nomesDe = (docs: readonly DocumentoLido[]): Map<string, string> =>
  new Map(docs.map((d) => [d.id, typeof d.dados['nome'] === 'string' ? d.dados['nome'].trim() : '']));

/** `veCusto`: D-29, quem não vê custo não lê `ProdutosCustos` e recebe os custos vazios. */
export function criarCatalogoParaAVenda(leitor: Leitor, veCusto: boolean) {
  return {
    nomesDasCategorias: async () => nomesDe(await leitor.lerColecaoDoCache(CATEGORIAS)),
    nomesDasColecoes: async () => nomesDe(await leitor.lerColecaoDoCache(COLECOES)),
    async produtosDasLinhas(ids: readonly string[]) {
      const lidos = await Promise.all(ids.map((id) => leitor.lerDoCache({ colecao: PRODUTOS, id })));
      return new Map(
        ids.flatMap((id, i) => {
          const dados = lidos[i];
          return dados ? [[id, produtoDaVendaDeV2(dados)] as const] : [];
        }),
      );
    },
    async custosDosProdutos() {
      if (!veCusto) return new Map<string, ReturnType<typeof custosDoProdutoDeV2>>();
      const doCache = await leitor.lerColecaoDoCache(CUSTOS_DOS_PRODUTOS);
      const docs = doCache.length > 0 ? doCache : await leitor.consultarColecao(CUSTOS_DOS_PRODUTOS, []);
      return new Map(docs.map((d) => [d.id, custosDoProdutoDeV2(d.dados)]));
    },
  };
}
