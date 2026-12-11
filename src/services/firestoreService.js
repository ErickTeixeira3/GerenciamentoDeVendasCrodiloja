import { sessaoAtiva } from "../app/sessaoAtiva";

// Fachada das telas antigas (F3, R-0011): mesmas assinaturas de antes. Desde a F3-T03 (R-0062), as leituras e os
// cadastros passam pelos repositórios dos módulos (src/modulos/*/infra/repositorios.ts); desde a F3-T04, as
// gravações de venda e de estoque passam pelos casos de uso (src/modulos/*/aplicacao/). Sai na F5-T08.
const repositorios = () => sessaoAtiva().repositorios;
const casosDeUso = () => sessaoAtiva().casosDeUso;

// Os repositórios devolvem Result; as telas antigas esperam uma exceção, mostrada com mensagemParaTela.
async function exigir(promessa) {
  const r = await promessa;
  if (!r.ok) throw r.erro;
  return r.valor;
}

// As leituras (os antigos subscribe*) saíram da fachada na F4-T01.c (R-0075): um listener por coleção liga as stores
// da sessão (src/app/colecoesDaSessao.ts), com o mesmo aviso no console e o erro original para o shell (M8).

export async function restoreDeletedDocument(collectionName, id, label = "Registro") {
  const { dados } = sessaoAtiva();
  const base = Object.values(repositorios())
    .map((r) => r.base)
    .find((b) => b && dados.caminhos.colecao(b.colecao) === collectionName);
  if (!base) throw new Error(`Coleção desconhecida: ${collectionName}`);
  return exigir(base.restaurar(id, { acao: "RESTAURACAO", detalhes: `${label} restaurado da lixeira` }));
}

// --- CATEGORIAS ---
export const addCategory = (nome) => exigir(repositorios().categorias.criar(nome));
export const updateCategory = (id, nome, oldNome = null) => exigir(repositorios().categorias.renomear(id, nome, oldNome));
export const deleteCategory = (id) => exigir(repositorios().categorias.excluir(id));

// --- COLEÇÕES ---
export const addCollectionDoc = (nome) => exigir(repositorios().colecoes.criar(nome));
export const updateCollectionDoc = (id, nome, oldNome = null) => exigir(repositorios().colecoes.renomear(id, nome, oldNome));
export const deleteCollectionDoc = (id) => exigir(repositorios().colecoes.excluir(id));

// --- ORIGENS (coleção de eventos) ---
export const setEventDeposit = (eventId, depositoId) => exigir(repositorios().origens.definirDeposito(eventId, depositoId));

// --- DEPÓSITOS ---
export const addDeposit = (data) => exigir(repositorios().depositos.criar(data));
export const updateDeposit = (id, data) => exigir(repositorios().depositos.atualizar(id, data));
export const deleteDeposit = (id) => exigir(repositorios().depositos.excluir(id));
// "Tornar Padrão": todos os depósitos da lista num lote só (F3-T04).
export const setDefaultDeposit = (depositoId, ids) => exigir(casosDeUso().estoque.definirDepositoPadrao(depositoId, ids));

// --- PRODUTOS ---
export const addProduct = (product) => exigir(repositorios().produtos.criar(product));
export const updateProduct = (id, product, previousProduct = null) =>
  exigir(repositorios().produtos.atualizar(id, product, previousProduct));
export const toggleProductActive = (id, currentStatus) => exigir(repositorios().produtos.alternarAtivo(id, currentStatus));
export const deleteProduct = (id) => exigir(repositorios().produtos.excluir(id));

// Estoque (F3-T04): casos de uso do módulo de estoque, com as escritas de hoje e a reposição em lotes de até 400.
export const updateProductStock = (id, newStock, depositoId = null, currentDepositStock = null) =>
  exigir(
    casosDeUso().estoque.definir({
      produtoId: id,
      novo: Number(newStock),
      depositoId,
      estoqueNaTela: typeof currentDepositStock === "number" ? currentDepositStock : null,
    }),
  );

export const adjustProductStock = (id, delta, depositoId = null, currentDepositStock = null, hasExplicitDepositStock = null) =>
  exigir(
    casosDeUso().estoque.ajustar({
      produtoId: id,
      delta: Number(delta),
      depositoId,
      estoqueNaTela: typeof currentDepositStock === "number" ? currentDepositStock : null,
      temEntrada: typeof hasExplicitDepositStock === "boolean" ? hasExplicitDepositStock : null,
    }),
  );

export const replenishStockBatch = (replenishments, depositoId = null) =>
  exigir(casosDeUso().estoque.repor(replenishments, depositoId));


// --- VENDAS ---

// O registro, a edição e o cancelamento da venda saíram da fachada (F5-T03.b2 e F5-T04.a): as telas do módulo vendas
// recebem os casos de uso `vendas.registrar`, `vendas.editar` e `vendas.cancelar` pelos provedores.


// --- REGRAS DE PREÇO POR ORIGEM ---
export const addPriceRule = (ruleData) => exigir(repositorios().regras.criar(ruleData));
export const updatePriceRule = (id, ruleData) => exigir(repositorios().regras.atualizar(id, ruleData));
export const togglePriceRuleActive = (id, currentActive) => exigir(repositorios().regras.alternarAtivo(id, currentActive));
export const deletePriceRule = (id) => exigir(repositorios().regras.excluir(id));

// --- PROMOÇÕES E DESCONTOS POR QUANTIDADE ---
export const addPromotion = (promoData) => exigir(repositorios().promocoes.criar(promoData));
export const updatePromotion = (id, promoData) => exigir(repositorios().promocoes.atualizar(id, promoData));
export const togglePromotionActive = (id, currentActive) => exigir(repositorios().promocoes.alternarAtivo(id, currentActive));
export const deletePromotion = (id) => exigir(repositorios().promocoes.excluir(id));

// --- DESCONTOS E TAXAS POR FORMA DE PAGAMENTO ---
export const savePaymentDiscounts = (discountsData) => exigir(repositorios().formas.salvar(discountsData));
// --- IMAGENS E ERROS (F3-T01: a mensagem do Firebase traduzida para as telas antigas) ---
export { convertImageToWebP } from "./storageService";
export { mensagemParaTela } from "./erros";
