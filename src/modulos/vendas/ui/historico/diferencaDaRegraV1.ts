// A diferença de preço pela regra da origem, como a lista de vendas mostra hoje (F5-T04.a; antes `VendasList.jsx`
// 104-196; VENHIS-*; M4: a regra da origem é a última ativa da lista). Conta em reais, com os números de hoje (D-18,
// D-81): a versão pelo preço de tabela gravado é da F7-T06. A tela mostra o total "sem a regra" riscado.
import type { ListaDeTelaV1, ObjetoDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';

type Documento = Readonly<Record<string, unknown>>;

export interface DiferencaDoItemV1 {
  readonly temDiferenca: boolean;
  readonly subtotalOriginal: number;
  readonly subtotalPraticado: number;
}

export interface DiferencaDaVendaV1 {
  readonly temDiferenca: boolean;
  readonly totalSemRegra: number;
}

export interface ContextoDaRegraV1 {
  readonly produtos: ReadonlyMap<string, ObjetoDeTelaV1>;
  readonly regras: ListaDeTelaV1;
  readonly regraPorOrigem: ReadonlyMap<string, ObjetoDeTelaV1>;
}

const texto = (v: unknown): string => (typeof v === 'string' ? v : '');
const mapa = (v: unknown): Documento | undefined => (v && typeof v === 'object' ? (v as Documento) : undefined);
const configurado = (v: unknown) => v !== undefined && Number(v) >= 0;

/** A regra ativa de cada origem: a última da lista vence (M4, como hoje). */
export function regraPorOrigemV1(regras: ListaDeTelaV1): Map<string, ObjetoDeTelaV1> {
  const porOrigem = new Map<string, ObjetoDeTelaV1>();
  for (const r of regras) {
    const origemId = texto(r['origemId']) || texto(r['eventoId']);
    if (origemId && r['ativo'] !== false) porOrigem.set(origemId, r);
  }
  return porOrigem;
}

export function diferencaDoItemV1(item: Documento, venda: Documento, contexto: ContextoDaRegraV1): DiferencaDoItemV1 {
  const produtoId = texto(item['produtoId']);
  const produto = contexto.produtos.get(produtoId);
  const precoOriginal = item['precoOriginal'];
  const precoDeTabela =
    precoOriginal !== undefined && precoOriginal !== null && !Number.isNaN(Number(precoOriginal))
      ? Number(precoOriginal)
      : produto?.['preco'] !== undefined
        ? Number(produto['preco'])
        : Number(item['precoUnitario']) || 0;
  const unitario = Number(item['precoUnitario']) || 0;
  const quantidade = Number(item['quantidade']) || 1;
  const comDiferenca = {
    temDiferenca: true,
    subtotalOriginal: precoDeTabela * quantidade,
    subtotalPraticado: unitario * quantidade,
  };

  // O preço gravado diz que veio da regra da origem.
  const origemPreco = texto(item['origemPreco']);
  if (origemPreco.startsWith('REGRA_ORIGEM') && precoDeTabela !== unitario) return comDiferenca;

  // A regra da venda ou a da origem tem preço para o produto, a coleção ou a categoria.
  const regraPreco = texto(venda['regraPrecoId']);
  const regra =
    (regraPreco ? contexto.regras.find((r) => r.id === regraPreco) : undefined) ??
    contexto.regraPorOrigem.get(texto(venda['origemId']) || texto(venda['eventoId']));
  if (regra && regra['ativo'] !== false && produto) {
    const categoriaId = texto(produto['categoriaId']) || texto(item['categoriaId']);
    const colecaoId = texto(produto['colecaoId']) || texto(item['colecaoId']);
    const temPreco =
      configurado(mapa(regra['precosPorProduto'])?.[produtoId]) ||
      (colecaoId !== '' && configurado(mapa(regra['precosPorColecao'])?.[colecaoId])) ||
      (categoriaId !== '' && configurado(mapa(regra['precosPorCategoria'])?.[categoriaId]));
    if (temPreco && precoDeTabela !== unitario) return comDiferenca;
  }
  return { temDiferenca: false, subtotalOriginal: unitario * quantidade, subtotalPraticado: unitario * quantidade };
}

export function diferencaDaVendaV1(venda: Documento, contexto: ContextoDaRegraV1): DiferencaDaVendaV1 {
  let original = 0;
  let praticado = 0;
  let algumItem = false;
  const itens = Array.isArray(venda['itens']) ? (venda['itens'] as Documento[]) : [];
  for (const item of itens) {
    const d = diferencaDoItemV1(item, venda, contexto);
    original += d.subtotalOriginal;
    praticado += d.subtotalPraticado;
    if (d.temDiferenca) algumItem = true;
  }
  const total = Number(venda['valorTotal']) || 0;
  const semRegra = total + (original - praticado);
  return { temDiferenca: algumItem && semRegra !== total, totalSemRegra: Math.max(0, semRegra) };
}
