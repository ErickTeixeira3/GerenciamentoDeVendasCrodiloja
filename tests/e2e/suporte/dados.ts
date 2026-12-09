// Dados sintéticos da caracterização E2E (F0-T12). Nada aqui vem da produção: nomes, preços e ids são
// inventados, mas os formatos imitam os que existem no banco de hoje (diagnóstico §4 e §10), inclusive os
// legados: `Nome` em vez de `nome`, coleção como referência ou como texto, formas de pagamento no
// formato antigo e no novo. As datas são relativas ao momento da carga, para os filtros de período.

export class Ref {
  constructor(readonly caminho: string) {}
}
type Valor = string | number | boolean | null | Date | Ref | Valor[] | { [campo: string]: Valor };
type Tipado = Record<string, unknown>;

/** Valor JS → valor tipado da API REST do Firestore. */
export function tipar(v: Valor): Tipado {
  if (v === null) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  if (v instanceof Ref) return { referenceValue: `projects/x/databases/(default)/documents/${v.caminho}` };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(tipar) } };
  return { mapValue: { fields: campos(v) } };
}
export const campos = (o: { [campo: string]: Valor }) =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [k, tipar(v)]));

/** Valor tipado → JS simples, para as asserções: timestamp vira texto ISO e referência vira `REF:<caminho>`. */
export function simples(t: Tipado | undefined): unknown {
  if (!t) return undefined;
  const [tipo, v] = Object.entries(t)[0] as [string, never];
  switch (tipo) {
    case 'nullValue':
      return null;
    case 'integerValue':
      return Number(v);
    case 'referenceValue':
      return `REF:${String(v).split('/documents/')[1]}`;
    case 'arrayValue':
      return ((v as { values?: Tipado[] }).values ?? []).map(simples);
    case 'mapValue':
      return Object.fromEntries(
        Object.entries((v as { fields?: Record<string, Tipado> }).fields ?? {}).map(([k, x]) => [k, simples(x)]),
      );
    default:
      return v;
  }
}

export const CONTA = { uid: 'wItVVPfRweVF1eItgSFnXQOW1qk1', email: 'usuario1@teste.local' };

/** Ids e nomes usados nos testes. */
export const D = {
  depLoja: 'dep-loja',
  depFeira: 'dep-feira',
  origemAlpha: { id: 'ev-alpha', nome: 'Alpha Feira' }, // 1ª em A-Z: é a origem inicial; consome da Feira
  origemBeta: { id: 'ev-beta', nome: 'Beta Loja' }, // tem regra de preço; sem depósito (usa o padrão)
  catBottons: { id: 'cat-bottons', nome: 'Bottons' },
  catChaveiros: { id: 'cat-chaveiros', nome: 'Chaveiros' }, // só com `Nome` (legado)
  catAdesivos: { id: 'cat-adesivos', nome: 'Adesivos' },
  colAurora: { id: 'col-aurora', nome: 'Aurora' },
  colBrisa: { id: 'col-brisa', nome: 'Brisa' },
  bottonG: { id: 'p-botton-g', nome: 'Botton Grande Azul', preco: 10, custo: 4 },
  bottonP: { id: 'p-botton-p', nome: 'Botton Pequeno Verde', preco: 5, custo: 2 },
  chaveiro: { id: 'p-chaveiro', nome: 'Chaveiro Lua', preco: 25, custo: 10 },
  adesivo: { id: 'p-adesivo', nome: 'Adesivo Estrela', preco: 3, custo: 1 },
  ima: { id: 'p-ima', nome: 'Ímã Solto', preco: 8, custo: 0 }, // sem categoria: grupo "Outros"
  inativo: { id: 'p-inativo', nome: 'Caneca Antiga', preco: 30, custo: 12 },
  regraBeta: 'regra-beta',
  promoBottons: { id: 'promo-bottons', nome: 'Combo 3 Bottons' },
};

type Documento = { caminho: string; fields: Tipado };
const doc = (caminho: string, dados: { [campo: string]: Valor }): Documento => ({ caminho, fields: campos(dados) });

export type Opcoes = { semPromocoes?: boolean; semProdutos?: boolean; semVendas?: boolean };

/** Documentos da caracterização. `agora` fixa as datas relativas. */
export function documentos(agora = new Date(), op: Opcoes = {}): Documento[] {
  const diasAtras = (n: number, hora = 15) => {
    const d = new Date(agora);
    d.setDate(d.getDate() - n);
    d.setHours(hora, 0, 0, 0);
    return d;
  };
  const criado = { criadoEm: diasAtras(200), atualizadoEm: diasAtras(200), criadoPor: 'vendedor' };
  const produto = (p: { id: string; nome: string; preco: number; custo: number }, extra: { [campo: string]: Valor }) =>
    doc(`Produtos/${p.id}`, {
      nome: p.nome,
      preco: p.preco,
      precoCusto: p.custo,
      ativo: true,
      fotoUrl: '',
      estoque: 0,
      ...criado,
      ...extra,
    });
  const item = (p: { id: string; nome: string; preco: number; custo: number }, q: number, cat: string) => ({
    produtoId: p.id,
    nome: p.nome,
    quantidade: q,
    precoUnitario: p.preco,
    subtotal: p.preco * q,
    precoCusto: p.custo,
    categoriaId: cat,
  });

  const lista: Documento[] = [
    doc(`Depositos/${D.depLoja}`, { nome: 'Loja', descricao: 'Estoque da loja', padrao: true, ...criado }),
    doc(`Depositos/${D.depFeira}`, { nome: 'Feira', descricao: '', padrao: false, ...criado }),
    doc(`Eventos/${D.origemAlpha.id}`, { nome: D.origemAlpha.nome, depositoId: D.depFeira, ...criado }),
    doc(`Eventos/${D.origemBeta.id}`, { nome: D.origemBeta.nome, ...criado }),
    doc(`Categorias/${D.catBottons.id}`, { nome: D.catBottons.nome, criadoEm: diasAtras(200) }),
    doc(`Categorias/${D.catChaveiros.id}`, { Nome: D.catChaveiros.nome, criadoEm: diasAtras(200) }),
    doc(`Categorias/${D.catAdesivos.id}`, { nome: D.catAdesivos.nome, Nome: D.catAdesivos.nome }),
    doc(`Colecoes/${D.colAurora.id}`, { nome: D.colAurora.nome, Nome: D.colAurora.nome }),
    doc(`Colecoes/${D.colBrisa.id}`, { Nome: D.colBrisa.nome }),
    doc('Configuracoes/formasPagamento', {
      // pix e débito no formato novo ({ taxa, desconto }); dinheiro e crédito no antigo ({ ativo, tipo, valor }).
      pix: { taxa: { ativo: false, tipo: 'pct', valor: 0 }, desconto: { ativo: true, tipo: 'pct', valor: 10 } },
      debito: { taxa: { ativo: true, tipo: 'pct', valor: 2 }, desconto: { ativo: false, tipo: 'pct', valor: 0 } },
      dinheiro: { ativo: true, tipo: 'val', valor: 2 },
      credito: { ativo: false, tipo: 'pct', valor: 0 },
      atualizadoEm: diasAtras(30),
    }),
    doc(`RegrasPreco/${D.regraBeta}`, {
      nomeRegra: `Regra - ${D.origemBeta.nome}`,
      origemId: D.origemBeta.id,
      eventoId: D.origemBeta.id,
      origemNome: D.origemBeta.nome,
      eventoNome: D.origemBeta.nome,
      ativo: true,
      precosPorProduto: { [D.bottonG.id]: 8 },
      precosPorCategoria: { [D.catChaveiros.id]: 20 },
      precosPorColecao: {},
      comissaoPadrao: { tipo: 'pct', valor: 5 },
      descontoPadrao: { tipo: 'pct', valor: 10 },
      ...criado,
    }),
  ];

  if (!op.semProdutos) {
    lista.push(
      produto(D.bottonG, {
        categoria: D.catBottons.id,
        colecao: new Ref(`Colecoes/${D.colAurora.id}`),
        estoque: 10,
        estoquePorDeposito: { [D.depFeira]: 6, [D.depLoja]: 4 },
      }),
      produto(D.bottonP, { categoria: D.catBottons.id, colecao: D.colBrisa.id, estoque: 3 }),
      produto(D.chaveiro, { categoria: D.catChaveiros.id, estoque: -1, estoquePorDeposito: { [D.depLoja]: -1 } }),
      produto(D.adesivo, { categoria: D.catAdesivos.id, colecao: D.colBrisa.id, estoque: 0 }),
      produto(D.ima, { estoque: 5 }),
      produto(D.inativo, { categoria: D.catBottons.id, ativo: false, estoque: 2 }),
    );
  }

  if (!op.semPromocoes) {
    lista.push(
      doc(`Promocoes/${D.promoBottons.id}`, {
        nome: D.promoBottons.nome,
        tipoAlvo: 'categoria',
        alvoIds: [D.catBottons.id],
        modoAplicacao: 'lote',
        quantidadeMinima: 3,
        tipoDesconto: 'val',
        valorDesconto: 5,
        origemIds: ['todas'],
        ativo: true,
        ...criado,
      }),
    );
  }

  if (!op.semVendas) {
    const venda = (id: string, quando: Date, dados: { [campo: string]: Valor }) =>
      doc(`Vendas/${id}`, {
        criadoEm: quando,
        atualizadoEm: quando,
        criadoPor: 'usuario2@teste.local',
        observacoes: '',
        excluido: false,
        ...dados,
      });
    lista.push(
      // Hoje, na Alpha: 2 bottons grandes + 1 adesivo, pix, com taxa zero.
      venda('v-hoje', diasAtras(0, 10), {
        eventoId: D.origemAlpha.id,
        eventoNome: D.origemAlpha.nome,
        origemId: D.origemAlpha.id,
        origemNome: D.origemAlpha.nome,
        depositoId: D.depFeira,
        depositoNome: 'Feira',
        itens: [item(D.bottonG, 2, D.catBottons.id), item(D.adesivo, 1, D.catAdesivos.id)],
        subtotal: 23,
        desconto: 0,
        valorTotal: 23,
        taxaPagamento: 0,
        valorLiquido: 23,
        formaPagamento: 'pix',
      }),
      // 10 dias atrás, na Beta (formato antigo: só eventoId), débito com taxa.
      venda('v-beta', diasAtras(10), {
        eventoId: D.origemBeta.id,
        eventoNome: D.origemBeta.nome,
        itens: [item(D.chaveiro, 1, D.catChaveiros.id)],
        subtotal: 25,
        desconto: 5,
        valorTotal: 20,
        taxaPagamento: 0.4,
        formaPagamento: 'debito',
      }),
      // 120 dias atrás: fora do período padrão de 90 dias.
      venda('v-antiga', diasAtras(120), {
        eventoId: D.origemAlpha.id,
        eventoNome: D.origemAlpha.nome,
        itens: [item(D.ima, 1, '')],
        subtotal: 8,
        desconto: 0,
        valorTotal: 8,
        formaPagamento: 'dinheiro',
      }),
      // Cancelada: não aparece.
      venda('v-cancelada', diasAtras(2), {
        eventoId: D.origemAlpha.id,
        eventoNome: D.origemAlpha.nome,
        itens: [item(D.bottonP, 1, D.catBottons.id)],
        subtotal: 5,
        desconto: 0,
        valorTotal: 5,
        formaPagamento: 'pix',
        excluido: true,
        cancelada: true,
      }),
    );
  }
  return lista;
}
