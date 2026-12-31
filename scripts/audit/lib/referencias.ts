// Referências fora das vendas (F15-T05.e, AF-72; plano §5.3, itens 1 e 9): os ids citados pelos movimentos de estoque,
// promoções, custos, fotos, regras de preço e edições. O que quebra uma conta ou o isolamento é erro; o id que não existe
// é uma referência órfã (aviso), como nas vendas. Referência a item excluído vale: a exclusão é lógica. Funções puras.
import type { Documento } from '../../migrations/lib/valores';
import type { Achados, ColecoesDaEmpresa } from './invariantesDeVenda';

interface Ids {
  has(id: string): boolean;
}

const textos = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const chaves = (v: unknown): string[] => (v && typeof v === 'object' ? Object.keys(v) : []);

function avisarOrfaos(caminho: string, oQue: string, citados: readonly string[], existentes: Ids, a: Achados): void {
  const orfaos = citados.filter((id) => !existentes.has(id));
  if (orfaos.length) a.avisos.push(`${caminho}: ${oQue} ${orfaos.join(', ')} sem documento (referência órfã).`);
}

const variantesDe = (produto: Documento): Ids =>
  new Set(textos((produto['variantes'] as Documento[] | undefined)?.map((v) => v['id'])));

/**
 * Um movimento cita uma loja e um depósito da empresa. Sem o depósito é erro: `calcularEstoques` não teria onde somar o
 * `delta`, e o saldo conferido ficaria certo sem ele.
 */
export function conferirMovimento(caminho: string, m: Documento, c: ColecoesDaEmpresa, a: Achados): void {
  const depositoId = String(m['depositoId']);
  const produtoId = String(m['produtoId']);
  if (!c.depositos.has(depositoId)) a.erros.push(`${caminho}: movimento no depósito ${depositoId}, que não existe.`);
  const produto = c.produtos.get(produtoId);
  if (!produto) avisarOrfaos(caminho, 'produto', [produtoId], c.produtos, a);
  else avisarOrfaos(caminho, 'variante', [String(m['varianteId'])], variantesDe(produto), a);
}

/** O alvo de uma promoção (categoria, coleção ou produto) e as origens do escopo. */
export function conferirPromocao(caminho: string, p: Documento, c: ColecoesDaEmpresa, a: Achados): void {
  const alvos: Readonly<Record<string, Ids>> = { categoria: c.categorias, colecao: c.colecoes, produto: c.produtos };
  const tipo = String(p['tipoAlvo']);
  const existentes = alvos[tipo];
  if (existentes) avisarOrfaos(caminho, tipo, textos(p['alvoIds']), existentes, a);
  const origens = new Set([...c.origensPorLoja.values()].flatMap((ids) => [...ids]));
  avisarOrfaos(caminho, 'origem', textos((p['escopo'] as Documento | undefined)?.['origemIds']), origens, a);
}

/** `ProdutosCustos/{produtoId}` e `FotosProdutos/{produtoId}`: o id é o de um produto, e o custo, o de uma variante. */
export function conferirDoProduto(
  caminho: string,
  produtoId: string,
  d: Documento,
  c: ColecoesDaEmpresa,
  a: Achados,
): void {
  const produto = c.produtos.get(produtoId);
  if (!produto) avisarOrfaos(caminho, 'produto', [produtoId], c.produtos, a);
  else avisarOrfaos(caminho, 'variante', chaves(d['porVariante']), variantesDe(produto), a);
}

/** As exceções de preço de uma regra. */
export function conferirPrecosDaRegra(caminho: string, r: Documento, c: ColecoesDaEmpresa, a: Achados): void {
  avisarOrfaos(caminho, 'categoria', chaves(r['precosPorCategoriaCentavos']), c.categorias, a);
  avisarOrfaos(caminho, 'colecao', chaves(r['precosPorColecaoCentavos']), c.colecoes, a);
  avisarOrfaos(caminho, 'produto', chaves(r['precosPorProdutoCentavos']), c.produtos, a);
}
