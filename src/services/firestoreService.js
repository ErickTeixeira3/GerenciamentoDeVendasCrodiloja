import { 
  collection, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  serverTimestamp, 
  query, 
  orderBy,
  writeBatch,
  increment,
  getDoc
} from "firebase/firestore";
import { db } from "./firebase";

// --- CATEGORIAS ---
export function subscribeCategories(callback) {
  const colRef = collection(db, "Categorias");
  return onSnapshot(colRef, (snapshot) => {
    const list = snapshot.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data(),
      // Normaliza para 'nome' mesmo se no banco tiver 'Nome'
      nome: docSnap.data().nome || docSnap.data().Nome || "Sem Nome"
    }));
    // Ordem alfabética por padrão
    list.sort((a, b) => (a.nome || "").localeCompare(b.nome || "", "pt-BR", { sensitivity: "base" }));
    callback(list);
  }, (error) => {
    console.error("Erro ao escutar Categorias:", error);
    callback([]);
  });
}

export async function addCategory(nome) {
  return await addDoc(collection(db, "Categorias"), {
    Nome: nome,
    nome: nome,
    criadoEm: serverTimestamp()
  });
}

export async function updateCategory(id, nome) {
  const docRef = doc(db, "Categorias", id);
  return await updateDoc(docRef, {
    Nome: nome,
    nome: nome,
    atualizadoEm: serverTimestamp()
  });
}

export async function deleteCategory(id) {
  const docRef = doc(db, "Categorias", id);
  return await deleteDoc(docRef);
}

// --- COLEÇÕES ---
export function subscribeCollections(callback) {
  const colRef = collection(db, "Colecoes");
  return onSnapshot(colRef, (snapshot) => {
    const list = snapshot.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data(),
      // Normaliza para 'nome' mesmo se no banco tiver 'Nome'
      nome: docSnap.data().nome || docSnap.data().Nome || "Sem Nome"
    }));
    // Ordem alfabética por padrão
    list.sort((a, b) => (a.nome || "").localeCompare(b.nome || "", "pt-BR", { sensitivity: "base" }));
    callback(list);
  }, (error) => {
    console.error("Erro ao escutar Coleções:", error);
    callback([]);
  });
}

export async function addCollectionDoc(nome) {
  return await addDoc(collection(db, "Colecoes"), {
    Nome: nome,
    nome: nome,
    criadoEm: serverTimestamp()
  });
}

export async function updateCollectionDoc(id, nome) {
  const docRef = doc(db, "Colecoes", id);
  return await updateDoc(docRef, {
    Nome: nome,
    nome: nome,
    atualizadoEm: serverTimestamp()
  });
}

export async function deleteCollectionDoc(id) {
  const docRef = doc(db, "Colecoes", id);
  return await deleteDoc(docRef);
}

// Aliases em português para conveniência
export const addColecao = addCollectionDoc;
export const updateColecao = updateCollectionDoc;
export const deleteColecao = deleteCollectionDoc;

// --- ORIGENS (COLEÇÃO FIRESTORE LEGADA: EVENTOS) ---
export function subscribeEvents(callback) {
  const colRef = collection(db, "Eventos");
  return onSnapshot(colRef, (snapshot) => {
    const list = snapshot.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data(),
      nome: docSnap.data().nome || docSnap.data().Nome || "Origem sem nome",
      depositoId: docSnap.data().depositoId || null
    }));
    // Ordem alfabética por padrão
    list.sort((a, b) => (a.nome || "").localeCompare(b.nome || "", "pt-BR", { sensitivity: "base" }));
    callback(list);
  }, (error) => {
    console.error("Erro ao escutar Origens:", error);
    callback([]);
  });
}

export async function addEvent(nome, depositoId = null) {
  return await addDoc(collection(db, "Eventos"), {
    nome: nome,
    depositoId: depositoId || null,
    criadoEm: serverTimestamp(),
    atualizadoEm: serverTimestamp(),
    criadoPor: "vendedor",
    atualizadoPor: "vendedor"
  });
}

export async function updateEvent(id, nome, depositoId) {
  const docRef = doc(db, "Eventos", id);
  const payload = {
    nome: nome,
    atualizadoEm: serverTimestamp(),
    atualizadoPor: "vendedor"
  };
  if (depositoId !== undefined) {
    payload.depositoId = depositoId || null;
  }
  return await updateDoc(docRef, payload);
}

export async function setEventDeposit(eventId, depositoId) {
  const docRef = doc(db, "Eventos", eventId);
  return await updateDoc(docRef, {
    depositoId: depositoId || null,
    atualizadoEm: serverTimestamp()
  });
}

export async function deleteEvent(id) {
  const docRef = doc(db, "Eventos", id);
  return await deleteDoc(docRef);
}

// Aliases para semântica de "Origens"
export const subscribeOrigens = subscribeEvents;
export const addOrigem = addEvent;
export const updateOrigem = updateEvent;
export const setOrigemDeposit = setEventDeposit;
export const deleteOrigem = deleteEvent;

// --- DEPÓSITOS / MULTI-CDS ---
export function subscribeDeposits(callback) {
  const colRef = collection(db, "Depositos");
  return onSnapshot(colRef, (snapshot) => {
    const list = snapshot.docs.map((docSnap) => {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        ...data,
        nome: data.nome || data.Nome || "Depósito sem nome",
        descricao: data.descricao || "",
        padrao: Boolean(data.padrao)
      };
    });
    // Ordem: depósito padrão primeiro, depois alfabético
    list.sort((a, b) => {
      if (a.padrao && !b.padrao) return -1;
      if (!a.padrao && b.padrao) return 1;
      return (a.nome || "").localeCompare(b.nome || "", "pt-BR", { sensitivity: "base" });
    });
    callback(list);
  }, (error) => {
    console.error("Erro ao escutar Depósitos:", error);
    callback([]);
  });
}

export async function addDeposit(data) {
  const nome = typeof data === 'string' ? data : (data.nome || "");
  const descricao = typeof data === 'object' ? (data.descricao || "") : "";
  const padrao = typeof data === 'object' ? Boolean(data.padrao) : false;

  return await addDoc(collection(db, "Depositos"), {
    nome: nome.trim(),
    descricao: descricao.trim(),
    padrao: padrao,
    criadoEm: serverTimestamp(),
    atualizadoEm: serverTimestamp()
  });
}

export async function updateDeposit(id, data) {
  const docRef = doc(db, "Depositos", id);
  const payload = {
    atualizadoEm: serverTimestamp()
  };
  if (data.nome !== undefined) payload.nome = data.nome.trim();
  if (data.descricao !== undefined) payload.descricao = data.descricao.trim();
  if (data.padrao !== undefined) payload.padrao = Boolean(data.padrao);

  return await updateDoc(docRef, payload);
}

export async function deleteDeposit(id) {
  const docRef = doc(db, "Depositos", id);
  return await deleteDoc(docRef);
}

// --- PRODUTOS ---
export function subscribeProducts(callback) {
  const colRef = collection(db, "Produtos");
  return onSnapshot(colRef, (snapshot) => {
    const list = snapshot.docs.map((docSnap) => {
      const data = docSnap.data();
      const colecaoRef = data.colecao || data.Colecao || data.colecaoRef;
      const colecaoId = typeof colecaoRef === "object" && colecaoRef?.id 
        ? colecaoRef.id 
        : (typeof colecaoRef === "string" ? colecaoRef : "");

      return {
        id: docSnap.id,
        ...data,
        nome: data.nome || data.Nome || "Produto sem nome",
        preco: Number(data.preco || 0),
        precoCusto: Number(data.precoCusto || 0),
        categoriaId: typeof data.categoria === "object" && data.categoria?.id 
          ? data.categoria.id 
          : (typeof data.categoria === "string" ? data.categoria : ""),
        colecaoId: colecaoId,
        ativo: data.ativo !== false, // Padrão é true (ativo)
        fotoUrl: data.fotoUrl || data.foto || data.imagemUrl || data.imagem || "",
        estoque: typeof data.estoque === "number" ? data.estoque : (Number(data.estoque) || 0),
        estoquePorDeposito: data.estoquePorDeposito || {}
      };
    });
    // Ordem alfabética por padrão
    list.sort((a, b) => (a.nome || "").localeCompare(b.nome || "", "pt-BR", { sensitivity: "base" }));
    callback(list);
  }, (error) => {
    console.error("Erro ao escutar Produtos:", error);
    callback([]);
  });
}

export async function addProduct(product) {
  const precoFinal = Math.round(Number(product.preco) * 100) / 100;
  const precoCustoFinal = Math.round(Number(product.precoCusto || 0) * 100) / 100;

  const payload = {
    nome: product.nome,
    preco: precoFinal,
    precoCusto: precoCustoFinal,
    categoria: product.categoriaId || "",
    fotoUrl: product.fotoUrl || "",
    ativo: (product.ativo === null || product.ativo === undefined || product.ativo === '') ? null : (product.ativo !== false),
    estoque: Number(product.estoque || 0),
    estoquePorDeposito: product.estoquePorDeposito || {},
    criadoEm: serverTimestamp(),
    atualizadoEm: serverTimestamp(),
    criadoPor: "vendedor",
    atualizadoPor: "vendedor"
  };

  // Se houver colecaoId, salva como DocumentReference (tipo Reference no Firebase)
  if (product.colecaoId) {
    payload.colecao = doc(db, "Colecoes", product.colecaoId);
  } else {
    payload.colecao = null;
  }

  return await addDoc(collection(db, "Produtos"), payload);
}

export async function updateProduct(id, product) {
  const precoFinal = Math.round(Number(product.preco) * 100) / 100;
  const precoCustoFinal = Math.round(Number(product.precoCusto || 0) * 100) / 100;

  const docRef = doc(db, "Produtos", id);
  const payload = {
    nome: product.nome,
    preco: precoFinal,
    precoCusto: precoCustoFinal,
    categoria: product.categoriaId || "",
    fotoUrl: product.fotoUrl || "",
    atualizadoEm: serverTimestamp(),
    atualizadoPor: "vendedor"
  };

  if (product.ativo !== undefined) {
    payload.ativo = product.ativo !== false;
  }
  if (product.estoque !== undefined) {
    payload.estoque = Number(product.estoque);
  }
  if (product.estoquePorDeposito !== undefined) {
    payload.estoquePorDeposito = product.estoquePorDeposito;
  }

  // Se houver colecaoId, salva como DocumentReference (tipo Reference no Firebase)
  if (product.colecaoId) {
    payload.colecao = doc(db, "Colecoes", product.colecaoId);
  } else {
    payload.colecao = null;
  }

  return await updateDoc(docRef, payload);
}

export async function toggleProductActive(id, currentStatus) {
  const docRef = doc(db, "Produtos", id);
  return await updateDoc(docRef, {
    ativo: !currentStatus,
    atualizadoEm: serverTimestamp()
  });
}

export async function updateProductStock(id, newStock, depositoId = null, currentDepositStock = null) {
  const docRef = doc(db, "Produtos", id);
  const num = Number(newStock);
  const updateFields = {
    atualizadoEm: serverTimestamp()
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

  return await updateDoc(docRef, updateFields);
}

export async function adjustProductStock(
  id, 
  delta, 
  depositoId = null, 
  currentDepositStock = null, 
  hasExplicitDepositStock = null
) {
  const docRef = doc(db, "Produtos", id);
  const step = Number(delta);
  const updateFields = {
    estoque: increment(step),
    atualizadoEm: serverTimestamp()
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

  return await updateDoc(docRef, updateFields);
}

export async function replenishStockBatch(replenishments, depositoId = null) {
  // replenishments: array de { produtoId, quantidade, currentDepositStock?, hasExplicitDepositStock? }
  const batch = writeBatch(db);
  for (const item of replenishments) {
    const qty = Number(item.quantidade);
    if (item.produtoId && !isNaN(qty) && qty !== 0) {
      const prodRef = doc(db, "Produtos", item.produtoId);
      const updateFields = {
        estoque: increment(qty),
        atualizadoEm: serverTimestamp()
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

export async function deleteProduct(id) {
  const docRef = doc(db, "Produtos", id);
  return await deleteDoc(docRef);
}

// --- VENDAS ---
export function subscribeSales(callback) {
  const colRef = collection(db, "Vendas");
  const q = query(colRef, orderBy("criadoEm", "desc"));
  return onSnapshot(q, (snapshot) => {
    const list = snapshot.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data()
    }));
    callback(list);
  }, (error) => {
    console.warn("Fallback ao escutar Vendas:", error);
    return onSnapshot(colRef, (snapshot) => {
      const list = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data()
      }));
      callback(list);
    });
  });
}

export async function createSale(saleData) {
  const batch = writeBatch(db);

  // 1. Cria a venda
  const salesColRef = collection(db, "Vendas");
  const newSaleDocRef = doc(salesColRef);
  batch.set(newSaleDocRef, {
    ...saleData,
    criadoEm: serverTimestamp(),
    atualizadoEm: serverTimestamp()
  });

  // 2. Abate do estoque de cada item vendido (valores negativos permitidos)
  if (Array.isArray(saleData.itens)) {
    for (const item of saleData.itens) {
      if (item.produtoId) {
        const prodRef = doc(db, "Produtos", item.produtoId);
        const qty = Number(item.quantidade || 1);
        const updateFields = {
          estoque: increment(-qty),
          atualizadoEm: serverTimestamp()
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

  // 1. Atualiza os dados da venda
  batch.update(saleDocRef, {
    ...updatedSaleData,
    atualizadoEm: serverTimestamp()
  });

  const depositoId = updatedSaleData?.depositoId || orig?.depositoId || null;

  // 2. Calcula a diferença de estoque por produto:
  // delta = originalQty - newQty
  // delta > 0: o usuário reduziu quantidade ou removeu o item -> estorna (+delta) para o estoque
  // delta < 0: o usuário aumentou quantidade ou adicionou novo item -> debita (-delta) do estoque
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
        const updateFields = {
          estoque: increment(delta),
          atualizadoEm: serverTimestamp()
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

export async function deleteSale(saleOrId, maybeItens) {
  const saleId = typeof saleOrId === 'object' ? saleOrId.id : saleOrId;
  let itens = typeof saleOrId === 'object' ? saleOrId.itens : maybeItens;
  let depositoId = typeof saleOrId === 'object' ? saleOrId.depositoId : null;

  const saleDocRef = doc(db, "Vendas", saleId);

  if (!itens || depositoId === undefined) {
    const saleSnap = await getDoc(saleDocRef);
    if (saleSnap.exists()) {
      const data = saleSnap.data();
      if (!itens) itens = data.itens || [];
      if (!depositoId) depositoId = data.depositoId || null;
    }
  }

  const batch = writeBatch(db);
  batch.delete(saleDocRef);

  // Estorna o estoque de todos os itens da venda cancelada
  if (Array.isArray(itens)) {
    for (const item of itens) {
      if (item.produtoId) {
        const qty = Number(item.quantidade || 0);
        if (qty > 0) {
          const prodRef = doc(db, "Produtos", item.produtoId);
          const prodSnap = await getDoc(prodRef);
          if (prodSnap.exists()) {
            const updateFields = {
              estoque: increment(qty),
              atualizadoEm: serverTimestamp()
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
            batch.update(prodRef, updateFields);
          }
        }
      }
    }
  }

  return await batch.commit();
}

// --- HELPER: CÁLCULO DE ESTOQUE POR DEPÓSITO OU TOTAL ---
export function getProductStock(product, depositoId, defaultDepositId = null) {
  if (!product) return 0;
  const estoquePorDep = product.estoquePorDeposito || {};
  const depKeys = Object.keys(estoquePorDep);

  // Se o seletor for "all" ou sem depósito específico:
  if (!depositoId || depositoId === 'all') {
    if (depKeys.length > 0) {
      // Soma de todos os depósitos
      return depKeys.reduce((acc, k) => acc + (Number(estoquePorDep[k]) || 0), 0);
    }
    // Fallback para estoque legado se estoquePorDeposito ainda estiver vazio
    return typeof product.estoque === 'number' ? product.estoque : (Number(product.estoque) || 0);
  }

  // Se houver registro explícito para o depósito:
  if (estoquePorDep[depositoId] !== undefined) {
    return Number(estoquePorDep[depositoId]) || 0;
  }

  // Se for o depósito padrão e não houver map explícito para ele:
  if (defaultDepositId && depositoId === defaultDepositId) {
    const outrosDepTotal = Object.entries(estoquePorDep)
      .filter(([k]) => k !== defaultDepositId)
      .reduce((acc, [_, v]) => acc + (Number(v) || 0), 0);
    const legado = typeof product.estoque === 'number' ? product.estoque : (Number(product.estoque) || 0);
    return Math.max(0, legado - outrosDepTotal);
  }

  return 0;
}

// --- REGRAS DE PREÇO POR ORIGEM ---
export function subscribePriceRules(callback) {
  const colRef = collection(db, "RegrasPreco");
  return onSnapshot(colRef, (snapshot) => {
    const list = snapshot.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data()
    }));
    callback(list);
  }, (error) => {
    console.error("Erro ao escutar Regras de Preço:", error);
    callback([]);
  });
}

export async function addPriceRule(ruleData) {
  return await addDoc(collection(db, "RegrasPreco"), {
    ...ruleData,
    ativo: ruleData.ativo !== undefined ? ruleData.ativo : true,
    criadoEm: serverTimestamp(),
    atualizadoEm: serverTimestamp()
  });
}

export async function updatePriceRule(id, ruleData) {
  const docRef = doc(db, "RegrasPreco", id);
  return await updateDoc(docRef, {
    ...ruleData,
    atualizadoEm: serverTimestamp()
  });
}

export async function togglePriceRuleActive(id, currentActive) {
  const docRef = doc(db, "RegrasPreco", id);
  return await updateDoc(docRef, {
    ativo: !currentActive,
    atualizadoEm: serverTimestamp()
  });
}

export async function deletePriceRule(id) {
  const docRef = doc(db, "RegrasPreco", id);
  return await deleteDoc(docRef);
}

// Helper: Obter preço efetivo do produto considerando regras da origem
export function getEffectiveProductPrice(product, priceRule) {
  if (!product) return 0;
  const basePrice = typeof product.preco === 'number' ? product.preco : (Number(product.preco) || 0);
  if (!priceRule || priceRule.ativo === false) {
    return basePrice;
  }

  // 1. Prioridade Máxima: Preço específico configurado para este produto
  if (priceRule.precosPorProduto && priceRule.precosPorProduto[product.id] !== undefined) {
    const custom = Number(priceRule.precosPorProduto[product.id]);
    if (!isNaN(custom) && custom >= 0) return custom;
  }

  // 2. Segunda Prioridade: Preço padrão configurado para a coleção do produto
  if (product.colecaoId && priceRule.precosPorColecao && priceRule.precosPorColecao[product.colecaoId] !== undefined) {
    const custom = Number(priceRule.precosPorColecao[product.colecaoId]);
    if (!isNaN(custom) && custom >= 0) return custom;
  }

  // 3. Terceira Prioridade: Preço padrão configurado para a categoria do produto
  if (product.categoriaId && priceRule.precosPorCategoria && priceRule.precosPorCategoria[product.categoriaId] !== undefined) {
    const custom = Number(priceRule.precosPorCategoria[product.categoriaId]);
    if (!isNaN(custom) && custom >= 0) return custom;
  }

  // Se nenhuma regra se aplicar, retorna o preço original de venda do produto
  return basePrice;
}

// --- IMAGENS / STORAGE ---
export { convertImageToWebP, uploadProductImage, deleteProductImage } from "./storageService";
