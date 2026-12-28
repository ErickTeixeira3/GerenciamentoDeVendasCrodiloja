// Base e constantes dos dados sintéticos v2 dos testes E2E (F0-T12, F6-T02.f).

export class Ref {
  constructor(readonly caminho: string) {}
}
export type Valor = string | number | boolean | null | Date | Ref | Valor[] | { [campo: string]: Valor };
export type Tipado = Record<string, unknown>;
export type Documento = { caminho: string; fields: Tipado };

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
export const EMPRESA_ID = 'crodiloja';
export const LOJA_ID = 'principal';
export const EMPRESA = `Empresas/${EMPRESA_ID}`;
export const LOJA = `${EMPRESA}/Lojas/${LOJA_ID}`;

export const PERMISSOES_TITULAR = [
  'assinatura.ver',
  'lojas.gerir',
  'equipe.empresa',
  'equipe.lojas',
  'catalogo.gerir',
  'auditoria.empresa',
  'equipe.vendedores',
  'custo.ver',
  'loja.configurar',
  'pdv.vender',
  'desconto.manual',
  'vendas.ver',
  'vendas.alterar',
  'estoque.movimentar',
  'auditoria.loja',
];

/** Ids e nomes usados nos testes. */
export const D = {
  depLoja: 'dep-loja',
  depFeira: 'dep-feira',
  origemAlpha: { id: 'ev-alpha', nome: 'Alpha Feira' }, // 1ª em A-Z: é a origem inicial; consome da Feira
  origemBeta: { id: 'ev-beta', nome: 'Beta Loja' }, // tem regra de preço; sem depósito (usa o padrão)
  catBottons: { id: 'cat-bottons', nome: 'Bottons' },
  catChaveiros: { id: 'cat-chaveiros', nome: 'Chaveiros' },
  catAdesivos: { id: 'cat-adesivos', nome: 'Adesivos' },
  colAurora: { id: 'col-aurora', nome: 'Aurora' },
  colBrisa: { id: 'col-brisa', nome: 'Brisa' },
  bottonG: { id: 'p-botton-g', nome: 'Botton Grande Azul', preco: 10, custo: 4 },
  bottonP: { id: 'p-botton-p', nome: 'Botton Pequeno Verde', preco: 5, custo: 2 },
  chaveiro: { id: 'p-chaveiro', nome: 'Chaveiro Lua', preco: 25, custo: 10 },
  adesivo: { id: 'p-adesivo', nome: 'Adesivo Estrela', preco: 3, custo: 1 },
  ima: { id: 'p-ima', nome: 'Ímã Solto', preco: 8, custo: 0 }, // sem categoria: grupo "Outros"
  inativo: { id: 'p-inativo', nome: 'Caneca Antiga', preco: 30, custo: 12 },
  regraBeta: 'ev-beta', // na v2, o id da regra é o da origem (M4)
  promoBottons: { id: 'promo-bottons', nome: 'Combo 3 Bottons' },
};

export const doc = (caminho: string, dados: { [campo: string]: Valor }): Documento => ({
  caminho,
  fields: campos(dados),
});

export const metaSemente = (em: Date) => ({
  criadoEm: em,
  criadoPorUid: 'semente',
  atualizadoEm: em,
  atualizadoPorUid: 'semente',
  versao: 1,
  schemaVersao: 2,
  excluido: false,
  excluidoEm: null,
  excluidoPorUid: null,
});

export const buscaDe = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export const diaEmSaoPaulo = (d: Date) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);

export type Opcoes = {
  semPromocoes?: boolean;
  semProdutos?: boolean;
  semVendas?: boolean;
  semAceiteTermos?: boolean;
  /** Um plano de teste de limite baixo (F14-T03.d): os limites que a assinatura da empresa leva, além dos `null`. */
  limites?: Partial<Record<'lojas' | 'produtos' | 'depositos' | 'membros' | 'fotos' | 'vendasMes', number | null>>;
};
