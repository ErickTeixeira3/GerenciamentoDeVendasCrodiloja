import { 
  collection, 
  updateDoc, 
  doc, 
  serverTimestamp, 
  writeBatch,
  increment,
  getDoc,
  arrayUnion,
  runTransaction
} from "firebase/firestore";
import { db, auth } from "../plataforma/infra/firebase/cliente";
import { sessaoDaContaAtual } from "../app/composicao.firebase";

// Fachada das telas antigas (F3, R-0011): mesmas assinaturas de antes. Desde a F3-T03 (R-0062), as leituras e os
// cadastros passam pelos repositórios dos módulos (src/modulos/*/infra/repositorios.ts); as gravações de venda e
// de estoque passam para os casos de uso na F3-T04. Sai na F5-T08.
const repositorios = () => sessaoDaContaAtual().repositorios;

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

// --- AUDITORIA E LOGS IN-DOCUMENT (CUSTO ZERO EXTRA NO FIRESTORE) ---
function getAuditActor() {
  const user = auth?.currentUser;
  return {
    uid: user?.uid || "desconhecido",
    email: user?.email || "sistema",
    em: new Date().toISOString()
  };
}

function buildLogEntry(acao, detalhes = "", alteracoes = null) {
  const actor = getAuditActor();
  const entry = {
    acao,
    por: actor.email,
    uid: actor.uid,
    em: actor.em,
    detalhes
  };
  if (alteracoes && Object.keys(alteracoes).length > 0) {
    entry.alteracoes = alteracoes;
  }
  return entry;
}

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

// --- PRODUTOS ---
export const subscribeProducts = (callback, onError) =>
  repositorios().produtos.ouvirParaTelaV1(callback, aoFalhar("Produtos", onError));
export const addProduct = (product) => exigir(repositorios().produtos.criar(product));
export const updateProduct = (id, product, previousProduct = null) =>
  exigir(repositorios().produtos.atualizar(id, product, previousProduct));
export const toggleProductActive = (id, currentStatus) => exigir(repositorios().produtos.alternarAtivo(id, currentStatus));
export const deleteProduct = (id) => exigir(repositorios().produtos.excluir(id));

export async function updateProductStock(id, newStock, depositoId = null, currentDepositStock = null) {
  const actor = getAuditActor();
  const docRef = doc(db, "Produtos", id);
  const num = Number(newStock);
  const updateFields = {
    atualizadoEm: serverTimestamp(),
    atualizadoPor: actor.email
  };

  if (depositoId && depositoId !== 'all') {
    updateFields[`estoquePorDeposito.${depositoId}`] = num;
    if (typeof currentDepositStock === 'number') {
      const diff = num - currentDepositStock;
      updateFields.estoque = increment(diff);
    }
  } else {
    updateFields.estoque = num;
  }

  updateFields.historicoLogs = arrayUnion(
    buildLogEntry(
      "ESTOQUE_MANUAL",
      `Estoque definido manualmente para ${num}${depositoId && depositoId !== 'all' ? ` (depósito: ${depositoId})` : ''}`,
      { de: currentDepositStock, para: num, depositoId: depositoId || 'all' }
    )
  );

  return await updateDoc(docRef, updateFields);
}

export async function adjustProductStock(
  id, 
  delta, 
  depositoId = null, 
  currentDepositStock = null, 
  hasExplicitDepositStock = null
) {
  const actor = getAuditActor();
  const docRef = doc(db, "Produtos", id);
  const step = Number(delta);
  const updateFields = {
    estoque: increment(step),
    atualizadoEm: serverTimestamp(),
    atualizadoPor: actor.email
  };

  if (depositoId && depositoId !== 'all') {
    let explicit = hasExplicitDepositStock;
    let baseStock = currentDepositStock;

    if (explicit === null || explicit === undefined) {
      try {
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          const data = snap.data();
          const depMap = data.estoquePorDeposito || {};
          explicit = depMap[depositoId] !== undefined;
          if (!explicit && typeof baseStock !== 'number') {
            baseStock = typeof data.estoque === 'number' ? data.estoque : (Number(data.estoque) || 0);
          }
        }
      } catch (e) {
        console.warn("Aviso ao verificar estoque existente no Firestore:", e);
      }
    }

    if (explicit) {
      updateFields[`estoquePorDeposito.${depositoId}`] = increment(step);
    } else {
      const base = typeof baseStock === 'number' ? baseStock : 0;
      updateFields[`estoquePorDeposito.${depositoId}`] = base + step;
    }
  }

  updateFields.historicoLogs = arrayUnion(
    buildLogEntry(
      "AJUSTE_ESTOQUE",
      `Ajuste rápido de estoque (${step > 0 ? `+${step}` : step})`,
      { delta: step, estoqueAnterior: currentDepositStock, depositoId: depositoId || 'all' }
    )
  );

  return await updateDoc(docRef, updateFields);
}

export async function replenishStockBatch(replenishments, depositoId = null) {
  const actor = getAuditActor();
  const batch = writeBatch(db);
  for (const item of replenishments) {
    const qty = Number(item.quantidade);
    if (item.produtoId && !isNaN(qty) && qty !== 0) {
      const prodRef = doc(db, "Produtos", item.produtoId);
      const updateFields = {
        estoque: increment(qty),
        atualizadoEm: serverTimestamp(),
        atualizadoPor: actor.email,
        historicoLogs: arrayUnion(
          buildLogEntry(
            "REPOSICAO_LOTE",
            `Reposição em lote (${qty > 0 ? `+${qty}` : qty} un.)`,
            { quantidadeAdicionada: qty, estoqueAnterior: item.currentDepositStock ?? null, depositoId: depositoId || 'all' }
          )
        )
      };
      if (depositoId && depositoId !== 'all') {
        if (item.hasExplicitDepositStock === false && typeof item.currentDepositStock === 'number') {
          updateFields[`estoquePorDeposito.${depositoId}`] = item.currentDepositStock + qty;
        } else {
          updateFields[`estoquePorDeposito.${depositoId}`] = increment(qty);
        }
      }
      batch.update(prodRef, updateFields);
    }
  }
  return await batch.commit();
}


// --- VENDAS ---
export const subscribeSales = (callback, onError) =>
  repositorios().vendas.ouvirParaTelaV1(callback, aoFalhar("Vendas", onError));

export async function createSale(saleData) {
  const actor = getAuditActor();
  const batch = writeBatch(db);

  const totalFinal = Number(saleData.valorTotal || 0);
  const descFinal = Number(saleData.desconto || 0);
  const naturezaDesc = saleData.auditoriaDesconto?.natureza || (descFinal > 0 ? "NAO_ESPECIFICADO" : "NENHUM");

  // 1. Cria a venda com trilha de auditoria completa no próprio documento
  const salesColRef = collection(db, "Vendas");
  const newSaleDocRef = doc(salesColRef);
  batch.set(newSaleDocRef, {
    ...saleData,
    excluido: false,
    criadoPor: actor.email,
    criadoPorUid: actor.uid,
    atualizadoPor: actor.email,
    criadoEm: serverTimestamp(),
    atualizadoEm: serverTimestamp(),
    historicoLogs: [
      buildLogEntry(
        "CRIACAO",
        `Venda criada no PDV (Total: R$ ${totalFinal.toFixed(2)}${descFinal > 0 ? ` | Desc: R$ ${descFinal.toFixed(2)} [${naturezaDesc}]` : ''})`,
        {
          valorTotal: totalFinal,
          subtotal: Number(saleData.subtotal || totalFinal),
          desconto: descFinal,
          naturezaDesconto: naturezaDesc,
          formaPagamento: saleData.formaPagamento || "pix",
          eventoNome: saleData.eventoNome || ""
        }
      )
    ]
  });

  // 2. Abate do estoque de cada item vendido (valores negativos permitidos)
  if (Array.isArray(saleData.itens)) {
    for (const item of saleData.itens) {
      if (item.produtoId) {
        const prodRef = doc(db, "Produtos", item.produtoId);
        const qty = Number(item.quantidade || 1);
        const updateFields = {
          estoque: increment(-qty),
          atualizadoEm: serverTimestamp(),
          atualizadoPor: actor.email
        };
        if (saleData.depositoId) {
          try {
            const prodSnap = await getDoc(prodRef);
            if (prodSnap.exists()) {
              const pData = prodSnap.data();
              const depMap = pData.estoquePorDeposito || {};
              if (depMap[saleData.depositoId] !== undefined) {
                updateFields[`estoquePorDeposito.${saleData.depositoId}`] = increment(-qty);
              } else {
                const baseStock = typeof pData.estoque === 'number' ? pData.estoque : (Number(pData.estoque) || 0);
                updateFields[`estoquePorDeposito.${saleData.depositoId}`] = baseStock - qty;
              }
            } else {
              updateFields[`estoquePorDeposito.${saleData.depositoId}`] = increment(-qty);
            }
          } catch (e) {
            updateFields[`estoquePorDeposito.${saleData.depositoId}`] = increment(-qty);
          }
        }
        batch.update(prodRef, updateFields);
      }
    }
  }

  await batch.commit();
  return newSaleDocRef;
}

export async function updateSale(saleId, originalSale, updatedSaleData) {
  const actor = getAuditActor();
  const batch = writeBatch(db);
  const saleDocRef = doc(db, "Vendas", saleId);

  // Se originalSale não foi passado completo com itens, busca do Firestore
  let orig = originalSale;
  if (!orig || !orig.itens) {
    const saleSnap = await getDoc(saleDocRef);
    if (saleSnap.exists()) {
      orig = saleSnap.data();
    }
  }

  const diff = {};
  const summaryParts = [];
  if (orig) {
    if (Number(orig.valorTotal || 0) !== Number(updatedSaleData.valorTotal || 0)) {
      diff.valorTotal = { de: Number(orig.valorTotal || 0), para: Number(updatedSaleData.valorTotal || 0) };
      summaryParts.push(`total: R$ ${Number(orig.valorTotal || 0).toFixed(2)} -> R$ ${Number(updatedSaleData.valorTotal || 0).toFixed(2)}`);
    }
    if (Number(orig.desconto || 0) !== Number(updatedSaleData.desconto || 0)) {
      diff.desconto = { de: Number(orig.desconto || 0), para: Number(updatedSaleData.desconto || 0) };
      summaryParts.push(`desconto: R$ ${Number(orig.desconto || 0).toFixed(2)} -> R$ ${Number(updatedSaleData.desconto || 0).toFixed(2)}`);
    }
    if ((orig.formaPagamento || "") !== (updatedSaleData.formaPagamento || "")) {
      diff.formaPagamento = { de: orig.formaPagamento || "", para: updatedSaleData.formaPagamento || "" };
      summaryParts.push(`pagamento: ${orig.formaPagamento} -> ${updatedSaleData.formaPagamento}`);
    }
    if ((orig.eventoNome || "") !== (updatedSaleData.eventoNome || "")) {
      diff.eventoNome = { de: orig.eventoNome || "", para: updatedSaleData.eventoNome || "" };
      summaryParts.push(`origem: ${orig.eventoNome} -> ${updatedSaleData.eventoNome}`);
    }
    const oldItemsStr = (orig.itens || []).map(i => `${i.quantidade}x ${i.nome} (R$${Number(i.precoUnitario || 0).toFixed(2)})`).join(", ");
    const newItemsStr = (updatedSaleData.itens || []).map(i => `${i.quantidade}x ${i.nome} (R$${Number(i.precoUnitario || 0).toFixed(2)})`).join(", ");
    if (oldItemsStr !== newItemsStr) {
      diff.itens = { de: oldItemsStr, para: newItemsStr };
      summaryParts.push(`itens alterados`);
    }
  }

  const logDetails = summaryParts.length > 0
    ? `Venda editada (${summaryParts.join(" | ")})`
    : `Venda editada`;

  // 1. Atualiza os dados da venda
  batch.update(saleDocRef, {
    ...updatedSaleData,
    atualizadoEm: serverTimestamp(),
    atualizadoPor: actor.email,
    historicoLogs: arrayUnion(buildLogEntry("EDICAO", logDetails, diff))
  });

  const depositoId = updatedSaleData?.depositoId || orig?.depositoId || null;

  // 2. Calcula a diferença de estoque por produto:
  const productDeltas = new Map();

  (orig?.itens || []).forEach((item) => {
    if (item.produtoId) {
      const current = productDeltas.get(item.produtoId) || 0;
      productDeltas.set(item.produtoId, current + Number(item.quantidade || 0));
    }
  });

  (updatedSaleData?.itens || []).forEach((item) => {
    if (item.produtoId) {
      const current = productDeltas.get(item.produtoId) || 0;
      productDeltas.set(item.produtoId, current - Number(item.quantidade || 0));
    }
  });

  for (const [produtoId, delta] of productDeltas.entries()) {
    if (delta !== 0) {
      const prodRef = doc(db, "Produtos", produtoId);
      const prodSnap = await getDoc(prodRef);
      if (prodSnap.exists()) {
        const pData = prodSnap.data();
        const updateFields = {
          estoque: increment(delta),
          atualizadoEm: serverTimestamp(),
          atualizadoPor: actor.email
        };
        if (depositoId) {
          const depMap = pData.estoquePorDeposito || {};
          if (depMap[depositoId] !== undefined) {
            updateFields[`estoquePorDeposito.${depositoId}`] = increment(delta);
          } else {
            const baseStock = typeof pData.estoque === 'number' ? pData.estoque : (Number(pData.estoque) || 0);
            updateFields[`estoquePorDeposito.${depositoId}`] = baseStock + delta;
          }
        }
        batch.update(prodRef, updateFields);
      }
    }
  }

  return await batch.commit();
}

// M1 (F1-T06): o cancelamento roda numa transação que relê a venda e os produtos. Se a venda já foi cancelada
// (clique duplo ou outro aparelho), nada é gravado e o estoque não é estornado de novo.
export async function deleteSale(saleOrId) {
  const actor = getAuditActor();
  const saleId = typeof saleOrId === 'object' ? saleOrId.id : saleOrId;
  const saleDocRef = doc(db, "Vendas", saleId);

  return await runTransaction(db, async (transaction) => {
    const saleSnap = await transaction.get(saleDocRef);
    if (!saleSnap.exists()) throw new Error("Venda não encontrada.");
    const sale = saleSnap.data();
    if (sale.cancelada || sale.excluido) {
      throw new Error("Esta venda já foi cancelada (em outro aparelho ou por outra pessoa). O estoque não foi estornado de novo.");
    }
    const depositoId = sale.depositoId || null;
    const itens = (Array.isArray(sale.itens) ? sale.itens : []).filter((item) => item.produtoId && Number(item.quantidade || 0) > 0);

    // Numa transação, todas as leituras vêm antes das escritas.
    const estornos = [];
    for (const item of itens) {
      const prodRef = doc(db, "Produtos", item.produtoId);
      estornos.push({ qty: Number(item.quantidade), prodRef, prodSnap: await transaction.get(prodRef) });
    }

    // Soft Delete: mantém a venda no banco com excluido: true e cancelada: true
    transaction.update(saleDocRef, {
      excluido: true,
      cancelada: true,
      excluidoEm: serverTimestamp(),
      excluidoPor: actor.email,
      excluidoPorUid: actor.uid,
      atualizadoEm: serverTimestamp(),
      atualizadoPor: actor.email,
      historicoLogs: arrayUnion(
        buildLogEntry("CANCELAMENTO", "Venda cancelada/excluída em tela (estoque estornado, registro mantido no banco)")
      )
    });

    // Estorna o estoque de todos os itens da venda cancelada
    for (const { qty, prodRef, prodSnap } of estornos) {
      if (!prodSnap.exists()) continue;
      const pData = prodSnap.data();
      const updateFields = {
        estoque: increment(qty),
        atualizadoEm: serverTimestamp(),
        atualizadoPor: actor.email,
        historicoLogs: arrayUnion(
          buildLogEntry("ESTORNO_VENDA", `Estorno de +${qty} un. por cancelamento de venda (${saleId})`, {
            vendaId: saleId,
            quantidadeEstornada: qty
          })
        )
      };
      if (depositoId) {
        const depMap = pData.estoquePorDeposito || {};
        if (depMap[depositoId] !== undefined) {
          updateFields[`estoquePorDeposito.${depositoId}`] = increment(qty);
        } else {
          const baseStock = typeof pData.estoque === 'number' ? pData.estoque : (Number(pData.estoque) || 0);
          updateFields[`estoquePorDeposito.${depositoId}`] = baseStock + qty;
        }
      }
      transaction.update(prodRef, updateFields);
    }
  });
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
