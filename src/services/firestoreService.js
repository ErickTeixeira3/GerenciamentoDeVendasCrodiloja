import { sessaoAtiva } from "../app/sessaoAtiva";

// Fachada das telas antigas (F3, R-0011): mesmas assinaturas de antes. Desde a F3-T03 (R-0062), as leituras e os
// cadastros passam pelos repositórios dos módulos (src/modulos/*/infra/repositorios.ts); desde a F3-T04, as
// gravações de venda e de estoque passam pelos casos de uso (src/modulos/*/aplicacao/). Sai na F5-T08.
const repositorios = () => sessaoAtiva().repositorios;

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

// Categorias, coleções, depósitos, produtos e estoque saíram da fachada na F5-T05: as telas do catálogo e do estoque
// recebem os repositórios e os casos de uso pelos provedores (`app/layout/dependenciasDeProdutos.ts`).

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
// --- ERROS (F3-T01: a mensagem do Firebase traduzida para as telas antigas) ---
export { mensagemParaTela } from "./erros";
