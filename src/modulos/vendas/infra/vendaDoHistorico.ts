// A venda gravada → a venda listada no histórico e aberta na edição (F7-T06, F7-T04, F13-T06; D-13, D-29; AF-25):
// a `VendaV2` do mapper, com o id, a versão (a da edição otimista, M2) e o custo de cada item, que vem de quem chama
// (D-29: quem não vê custo recebe 0). Antes, o histórico recebia o objeto no formato da tela de hoje, em reais
// (`vendaParaTelaV1.ts`, que foi para as migrações em `scripts/migrations/lib/v1/`).
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { centavos } from '@plataforma/dominio/dinheiro';
import { custoVigenteEm, type RegistroDeCustoHistorico } from '../dominio/checkout/lucro';
import type { ItemDaVendaListada, VendaListada } from '../dominio/historicoV2';
import { instanteGravado, listaGravada, textoGravado } from './documentoGravado';
import { vendaDeDocumentoV2 } from './mapperV2';

type Documento = Readonly<Record<string, unknown>>;

/** O custo unitário (centavos) de um item, dado por quem chama; sem custo (quem não vê custo, D-29): 0. */
export type CustoDoItem = (item: Documento) => number;

/**
 * Custo unitário de um item: o gravado na venda (`VendasCustos`), senão o do produto (`ProdutosCustos.porVariante`):
 * o vigente no instante `em`, pelo histórico, quando ele é dado; senão o de hoje. Nada disso: 0.
 */
export function custoDoItemV2(
  item: Documento,
  custoDaVenda: Documento | null | undefined,
  custoDoProduto: Documento | null | undefined,
  em?: Date,
): number {
  const daVenda = listaGravada(custoDaVenda?.['itens']).find(
    (c) => c['varianteId'] === item['varianteId'] || c['produtoId'] === item['produtoId'],
  );
  if (daVenda) return Number(daVenda['custoUnitarioCentavos']) || 0;
  const porVariante = custoDoProduto?.['porVariante'] as Documento | undefined;
  const daVariante = porVariante?.[textoGravado(item['varianteId'])] as Documento | undefined;
  const custoAtual = centavos(Number(daVariante?.['custoCentavos']) || 0);
  if (!em) return custoAtual;
  const historico: RegistroDeCustoHistorico[] = [];
  for (const h of listaGravada(daVariante?.['historico'])) {
    const desde = instanteGravado(h['desde']);
    if (desde) historico.push({ desde, custoCentavos: centavos(Number(h['custoCentavos']) || 0) });
  }
  return custoVigenteEm(historico, custoAtual, em);
}

const nomeOuNulo = (v: unknown): string | null => (typeof v === 'string' ? v : null);

/** O item gravado, com os padrões que a tela sempre usou para os campos que faltam nas vendas antigas. */
function itemListado(i: Documento, custoDoItem: CustoDoItem): ItemDaVendaListada {
  const produtoId = textoGravado(i['produtoId']);
  return {
    produtoId,
    varianteId: textoGravado(i['varianteId']) || produtoId,
    produtoVersao: Number(i['produtoVersao']) || 1,
    tipoProduto: textoGravado(i['tipoProduto']) || 'simples',
    nome: textoGravado(i['nome']),
    varianteDescricao: textoGravado(i['varianteDescricao']),
    categoriaId: textoGravado(i['categoriaId']) || null,
    categoriaNome: nomeOuNulo(i['categoriaNome']),
    colecaoId: textoGravado(i['colecaoId']) || null,
    colecaoNome: nomeOuNulo(i['colecaoNome']),
    unidade: textoGravado(i['unidade']) || 'un',
    quantidade: Number(i['quantidade']) || 0,
    precoTabelaCentavos: Number(i['precoTabelaCentavos']) || 0,
    precoUnitarioCentavos: Number(i['precoUnitarioCentavos']) || 0,
    origemPreco: textoGravado(i['origemPreco']),
    subtotalCentavos: Number(i['subtotalCentavos']) || 0,
    descontoAlocadoCentavos: Number(i['descontoAlocadoCentavos']) || 0,
    totalCentavos: Number(i['totalCentavos']) || 0,
    custoUnitarioCentavos: custoDoItem(i),
  };
}

/** A venda gravada como o histórico a lista e a edição a abre (o nome vem da F7-T06; desde a F13-T06, `VendaListada`). */
export function enriquecerVendaParaHistorico(id: string, dados: Dados, custoDoItem: CustoDoItem): VendaListada {
  return {
    ...vendaDeDocumentoV2(dados),
    id,
    versao: Number(dados['versao']) || 0,
    itens: listaGravada(dados['itens']).map((i) => itemListado(i, custoDoItem)),
  };
}
