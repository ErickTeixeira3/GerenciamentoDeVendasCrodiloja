import { sessaoDaContaAtual } from "../app/composicao.firebase";

// Fachada das telas antigas (F3, R-0011): mesmas assinaturas de antes. Desde a F3-T03 (R-0062), as leituras e os
// cadastros passam pelos repositórios dos módulos (src/modulos/*/infra/repositorios.ts); desde a F3-T04, as
// gravações de venda e de estoque passam pelos casos de uso (src/modulos/*/aplicacao/). Sai na F5-T08.
const repositorios = () => sessaoDaContaAtual().repositorios;
const casosDeUso = () => sessaoDaContaAtual().casosDeUso;

// Os repositórios devolvem Result; as telas antigas esperam uma exceção, mostrada com mensagemParaTela.
async function exigir(promessa) {
  const r = await promessa;
  if (!r.ok) throw r.erro;
  return r.valor;
}

// Erro de leitura: o aviso no console e o onError do assinante com o erro original (M8), como antes.
const aoFalhar = (rotulo, onError) => (erro) => {
  console.error(`Erro ao escutar ${rotulo}:`, erro.causa ?? erro);
  onError?.(erro.causa ?? erro);
};

export async function restoreDeletedDocument(collectionName, id, label = "Registro") {
  const { dados } = sessaoDaContaAtual();
  const base = Object.values(repositorios())
    .map((r) => r.base)
    .find((b) => b && dados.caminhos.colecao(b.colecao) === collectionName);
  if (!base) throw new Error(`Coleção desconhecida: ${collectionName}`);
  return exigir(base.restaurar(id, { acao: "RESTAURACAO", detalhes: `${label} restaurado da lixeira` }));
}

// --- CATEGORIAS ---
export const subscribeCategories = (callback, onError) =>
  repositorios().categorias.ouvirParaTelaV1(callback, aoFalhar("Categorias", onError));
export const addCategory = (nome) => exigir(repositorios().categorias.criar(nome));
export const updateCategory = (id, nome, oldNome = null) => exigir(repositorios().categorias.renomear(id, nome, oldNome));
export const deleteCategory = (id) => exigir(repositorios().categorias.excluir(id));

// --- COLEÇÕES ---
export const subscribeCollections = (callback, onError) =>
  repositorios().colecoes.ouvirParaTelaV1(callback, aoFalhar("Coleções", onError));
export const addCollectionDoc = (nome) => exigir(repositorios().colecoes.criar(nome));
export const updateCollectionDoc = (id, nome, oldNome = null) => exigir(repositorios().colecoes.renomear(id, nome, oldNome));
export const deleteCollectionDoc = (id) => exigir(repositorios().colecoes.excluir(id));

// --- ORIGENS (coleção de eventos) ---
export const subscribeEvents = (callback, onError) =>
  repositorios().origens.ouvirParaTelaV1(callback, aoFalhar("Origens", onError));
export const addEvent = (nome, depositoId = null) => exigir(repositorios().origens.criar(nome, depositoId));
export const updateEvent = (id, nome, depositoId) => exigir(repositorios().origens.atualizar(id, nome, depositoId));
export const setEventDeposit = (eventId, depositoId) => exigir(repositorios().origens.definirDeposito(eventId, depositoId));
export const deleteEvent = (id) => exigir(repositorios().origens.excluir(id));

// --- DEPÓSITOS ---
export const subscribeDeposits = (callback, onError) =>
  repositorios().depositos.ouvirParaTelaV1(callback, aoFalhar("Depósitos", onError));
export const addDeposit = (data) => exigir(repositorios().depositos.criar(data));
export const updateDeposit = (id, data) => exigir(repositorios().depositos.atualizar(id, data));
export const deleteDeposit = (id) => exigir(repositorios().depositos.excluir(id));
// "Tornar Padrão": todos os depósitos da lista num lote só (F3-T04).
export const setDefaultDeposit = (depositoId, ids) => exigir(casosDeUso().estoque.definirDepositoPadrao(depositoId, ids));

// --- PRODUTOS ---
export const subscribeProducts = (callback, onError) =>
  repositorios().produtos.ouvirParaTelaV1(callback, aoFalhar("Produtos", onError));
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
export const subscribeSales = (callback, onError) =>
  repositorios().vendas.ouvirParaTelaV1(callback, aoFalhar("Vendas", onError));

// A6 (F3-T04): a venda é registrada no aparelho e a função volta na hora, mesmo sem rede. A recusa do servidor,
// se vier depois, fica no console (o estoque e a venda voltam sozinhos no cache).
export async function createSale(saleData) {
  const { id, noServidor } = await exigir(casosDeUso().vendas.registrar(saleData));
  noServidor.then((r) => {
    if (!r.ok) console.error("Venda recusada pelo servidor:", r.erro.causa ?? r.erro);
  });
  return { id };
}

// M2 (F3-T04): a edição roda numa transação que relê a venda gravada (não a cópia que a tela abriu, o
// `originalSale`) e recusa a venda cancelada.
export async function updateSale(saleId, _originalSale, updatedSaleData) {
  return exigir(casosDeUso().vendas.editar(saleId, updatedSaleData));
}

// M1 (F1-T06; desde a F3-T04, no caso de uso cancelarVenda): uma transação relê a venda e os produtos. Se a venda
// já foi cancelada (clique duplo ou outro aparelho), nada é gravado e o estoque não é estornado de novo.
export async function deleteSale(saleOrId) {
  const saleId = typeof saleOrId === "object" ? saleOrId.id : saleOrId;
  return exigir(casosDeUso().vendas.cancelar(saleId));
}


// --- REGRAS DE PREÇO POR ORIGEM ---
export const subscribePriceRules = (callback, onError) =>
  repositorios().regras.ouvirParaTelaV1(callback, aoFalhar("Regras de Preço", onError));
export const addPriceRule = (ruleData) => exigir(repositorios().regras.criar(ruleData));
export const updatePriceRule = (id, ruleData) => exigir(repositorios().regras.atualizar(id, ruleData));
export const togglePriceRuleActive = (id, currentActive) => exigir(repositorios().regras.alternarAtivo(id, currentActive));
export const deletePriceRule = (id) => exigir(repositorios().regras.excluir(id));

// --- PROMOÇÕES E DESCONTOS POR QUANTIDADE ---
export const subscribePromotions = (callback, onError) =>
  repositorios().promocoes.ouvirParaTelaV1(callback, aoFalhar("Promoções", onError));
export const addPromotion = (promoData) => exigir(repositorios().promocoes.criar(promoData));
export const updatePromotion = (id, promoData) => exigir(repositorios().promocoes.atualizar(id, promoData));
export const togglePromotionActive = (id, currentActive) => exigir(repositorios().promocoes.alternarAtivo(id, currentActive));
export const deletePromotion = (id) => exigir(repositorios().promocoes.excluir(id));

// --- DESCONTOS E TAXAS POR FORMA DE PAGAMENTO ---
export const subscribePaymentDiscounts = (callback, onError) =>
  repositorios().formas.ouvirParaTelaV1(callback, aoFalhar("descontos de formas de pagamento", onError));
export const savePaymentDiscounts = (discountsData) => exigir(repositorios().formas.salvar(discountsData));
// --- IMAGENS E ERROS (F3-T01: a mensagem do Firebase traduzida para as telas antigas) ---
export { convertImageToWebP } from "./storageService";
export { mensagemParaTela } from "./erros";
