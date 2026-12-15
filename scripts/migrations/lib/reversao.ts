// Reversão da virada (F6-T08; plano §6.1, "Reversão depois da virada"; RSK-16; D-42, D-76). Funções puras, sem rede
// nem disco: a partir da raiz (v1, congelada desde a virada) e dos dados v2 da empresa, planeja o que volta para a
// raiz, no formato v1 que a release anterior lê e grava (R4):
//
// - **Vendas feitas ou mudadas depois da virada:** as v2 sem `legado` (registradas no modelo novo) e as legadas com
//   `versao` maior que 1 (editadas ou canceladas no modelo novo; a M012 grava a versão 1). A venda nova vira um
//   documento v1 completo (como o `vendaDoPdvV1` e o `criarNoLote` da R4); a legada é a da raiz com os campos que
//   mudaram, como a edição e o cancelamento da R4 gravam. O histórico (`historicoLogs`) ganha uma entrada
//   `REVERSAO_V2`.
// - **Estoque:** o efeito das vendas acima (o que a raiz já baixou × o `estoqueAplicado` da v2) e os
//   `MovimentosEstoque` da loja gravados depois da virada (os da migração têm `uid: migracao`) viram, por produto e
//   depósito, uma diferença aplicada no documento do produto da raiz (`estoque` e `estoquePorDeposito`), como o
//   ajuste da aba Produtos da R4 (`planejarAjusteV1`: o depósito sem entrada parte do que a tela mostra). A venda
//   antiga sem depósito (D-36) mexe só no total, como na R4.
//
// O que a v2 mudou fora das vendas e do estoque (cadastros, preços, promoções) não volta (§6.1). A contagem física
// (F6-T03) também não: a raiz continua com o estoque de antes da virada, mais o que mudou depois dela.
//
// Cada documento da raiz é escrito inteiro, com os campos que não mudam copiados do formato REST lido (as referências
// v1 continuam referências), e com pré-condição (`exists: false` ou o `updateTime` lido): a trava é a do
// `ops:restaurar`.
import { ATOR_DA_MIGRACAO, idDeReferencia, textoV1 } from './comuns';
import {
  AUTOR_DA_REVERSAO,
  SEM_DEPOSITO,
  type DocV2Lido,
  type EntradaDaReversao,
  type EscritaDaReversao,
  type PlanoDaReversao,
  type UnidadesRevertidas,
} from './reversaoTipos';
import { comLogs, entradaDaReversao, lista, texto, vendaV1Alterada, vendaV1Nova } from './reversaoVendas';
import { codificarCampos, type Documento } from './valores';

export * from './reversaoTipos';

// ——— Estoque ———

type Efeito = Map<string, number>;
const chave = (produtoId: string, depositoId: string | null) => `${produtoId}\u0000${depositoId ?? ''}`;
const somarEm = (m: Efeito, k: string, q: number) => m.set(k, (m.get(k) ?? 0) + q);

/** O que a venda da raiz baixou do estoque (positivo), por produto e depósito (sem depósito: só o total). */
export function efeitoDaVendaDaRaiz(d: Documento | undefined): Efeito {
  const efeito: Efeito = new Map();
  if (!d || d['cancelada'] || d['excluido']) return efeito;
  const deposito = idDeReferencia(d['depositoId']);
  for (const i of lista(d['itens'])) {
    const produtoId = idDeReferencia(i['produtoId']);
    const qtd = Number(i['quantidade']) || 0;
    if (produtoId && qtd) somarEm(efeito, chave(produtoId, deposito), qtd);
  }
  return efeito;
}

/** O que a versão atual da venda v2 baixou (`estoqueAplicado`); `semDeposito`: a venda antiga não tinha (D-36). */
export function efeitoDaVendaV2(v: Documento, semDeposito: boolean): Efeito {
  const efeito: Efeito = new Map();
  const itens = lista(v['itens']);
  for (const a of lista(v['estoqueAplicado'])) {
    const variante = texto(a['varianteId']);
    const produtoId = texto(itens.find((i) => i['varianteId'] === variante)?.['produtoId']) || variante;
    somarEm(efeito, chave(produtoId, semDeposito ? null : texto(a['depositoId'])), Number(a['quantidade']) || 0);
  }
  return efeito;
}

/** O depósito padrão da R4 (`depositoPadraoV1`): o marcado, senão o primeiro pela ordem da tela. */
export function depositoPadraoDaRaiz(depositos: readonly DocV2Lido[]): string | null {
  const ativos = depositos.filter((d) => !d.dados['excluido']);
  const marcado = ativos.filter((d) => d.dados['padrao']).sort((a, b) => a.id.localeCompare(b.id))[0];
  if (marcado) return marcado.id;
  const nome = (d: DocV2Lido) => textoV1(d.dados['nome'], d.dados['Nome']);
  return [...ativos].sort((a, b) => nome(a).localeCompare(nome(b), 'pt-BR', { sensitivity: 'base' }))[0]?.id ?? null;
}

/**
 * O estoque v1 do produto depois das diferenças (`planejarAjusteV1` da R4): o total soma tudo; o depósito com entrada
 * soma; o sem entrada parte do que a tela mostra (o padrão: o total menos os outros; os demais: 0).
 */
export function estoqueV1Depois(
  produto: Documento,
  diferencas: readonly { readonly depositoId: string | null; readonly delta: number }[],
  padraoId: string | null,
): { estoque: number; estoquePorDeposito: Record<string, number> } {
  let total = Number(produto['estoque']) || 0;
  const porDeposito: Record<string, number> = {};
  for (const [id, q] of Object.entries((produto['estoquePorDeposito'] as Documento | null) ?? {}))
    porDeposito[id] = Number(q) || 0;
  for (const { depositoId, delta } of diferencas) {
    if (depositoId) {
      const soma = Object.values(porDeposito).reduce((t, q) => t + q, 0);
      const base = Object.hasOwn(porDeposito, depositoId)
        ? (porDeposito[depositoId] as number)
        : depositoId === padraoId
          ? Math.max(0, total - soma)
          : 0;
      porDeposito[depositoId] = base + delta;
    }
    total += delta;
  }
  return { estoque: total, estoquePorDeposito: porDeposito };
}

// ——— Plano ———

/**
 * A venda v2 é de depois da virada? Registrada no modelo novo, ou legada e mudada por alguém depois da M012 (a M014
 * também sobe a versão das vendas de teste, mas com `atualizadoPorUid: migracao`).
 */
export const ehVendaDepoisDaVirada = (v: Documento): boolean =>
  v['legado'] !== true || ((Number(v['versao']) || 1) > 1 && v['atualizadoPorUid'] !== ATOR_DA_MIGRACAO);

/** O movimento é de depois da virada? (os da migração têm `uid: migracao`; só os da loja revertida). */
export const ehMovimentoDepoisDaVirada = (m: Documento, lojaId: string): boolean =>
  m['uid'] !== ATOR_DA_MIGRACAO && m['lojaId'] === lojaId;

export function planejarReversao(e: EntradaDaReversao): PlanoDaReversao {
  const avisos: string[] = [];
  const escritas: EscritaDaReversao[] = [];
  const vendasNovas: string[] = [];
  const vendasAlteradas: string[] = [];
  const vendasIguais: string[] = [];
  const diferencas: Efeito = new Map();

  const vendas = e.vendasV2.filter((v) => ehVendaDepoisDaVirada(v.dados)).sort((a, b) => a.id.localeCompare(b.id));
  for (const { id, dados: v } of vendas) {
    const caminho = `${e.colecoesDaRaiz.vendas}/${id}`;
    const naRaiz = e.raizVendas.get(id);
    if (!naRaiz) {
      if (v['legado'] === true) avisos.push(`Venda legada ${id} não está mais na raiz: volta como venda nova.`);
      escritas.push({ caminho, tipo: 'venda', acao: 'criar', fields: codificarCampos(vendaV1Nova(e, id, v), caminho) });
      vendasNovas.push(id);
    } else {
      const alterada = vendaV1Alterada(e, id, naRaiz, v);
      if (!alterada) {
        vendasIguais.push(id);
        continue;
      }
      escritas.push({
        caminho,
        tipo: 'venda',
        acao: 'sobrescrever',
        fields: alterada.fields,
        updateTime: naRaiz.updateTime,
      });
      vendasAlteradas.push(id);
    }
    // Diferença de estoque: o que a raiz já baixou menos o que a v2 baixou (positivo volta ao estoque).
    const semDeposito = Boolean(naRaiz) && !idDeReferencia(naRaiz?.dados['depositoId']);
    for (const [k, q] of efeitoDaVendaDaRaiz(naRaiz?.dados)) somarEm(diferencas, k, q);
    for (const [k, q] of efeitoDaVendaV2(v, semDeposito)) somarEm(diferencas, k, -q);
  }

  const movimentos = e.movimentosV2.filter((m) => ehMovimentoDepoisDaVirada(m.dados, e.lojaId));
  for (const { dados: m } of movimentos) {
    const delta = Number(m['delta']) || 0;
    if (delta) somarEm(diferencas, chave(texto(m['produtoId']), texto(m['depositoId']) || null), delta);
  }

  // Diferenças por produto, aplicadas no documento da raiz.
  const porProduto = new Map<string, { depositoId: string | null; delta: number }[]>();
  for (const [k, delta] of [...diferencas].sort(([a], [b]) => a.localeCompare(b))) {
    if (!delta) continue;
    const [produtoId, deposito] = k.split('\u0000') as [string, string];
    const doProduto = porProduto.get(produtoId) ?? [];
    doProduto.push({ depositoId: deposito || null, delta });
    porProduto.set(produtoId, doProduto);
  }
  const padraoId = depositoPadraoDaRaiz(e.raizDepositos);
  const unidades: UnidadesRevertidas[] = [];
  for (const [produtoId, difs] of porProduto) {
    const produto = e.raizProdutos.get(produtoId);
    if (!produto) {
      avisos.push(
        `Produto ${produtoId} não existe na raiz (criado no modelo novo?): ${difs.map((d) => `${d.delta > 0 ? '+' : ''}${d.delta}`).join(', ')} un. ficam de fora.`,
      );
      continue;
    }
    const depois = estoqueV1Depois(produto.dados, difs, padraoId);
    const log = entradaDaReversao(e, 'Estoque trazido de volta do modelo novo (reversão da virada)', {
      diferencas: Object.fromEntries(difs.map((d) => [d.depositoId ?? SEM_DEPOSITO, d.delta])),
    });
    const caminho = `${e.colecoesDaRaiz.produtos}/${produtoId}`;
    escritas.push({
      caminho,
      tipo: 'produto',
      acao: 'sobrescrever',
      updateTime: produto.updateTime,
      fields: {
        ...produto.fields,
        ...codificarCampos({ ...depois, atualizadoEm: e.agora, atualizadoPor: AUTOR_DA_REVERSAO }, caminho),
        historicoLogs: comLogs(produto.fields, [log]),
      },
    });
    for (const d of difs) unidades.push({ produtoId, ...d });
  }

  return { escritas, vendasNovas, vendasAlteradas, vendasIguais, movimentos: movimentos.length, unidades, avisos };
}
