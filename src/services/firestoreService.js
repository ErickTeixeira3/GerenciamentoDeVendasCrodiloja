import { 
  collection, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  doc, 
  serverTimestamp, 
  query, 
  orderBy,
  writeBatch,
  increment,
  getDoc,
  setDoc,
  arrayUnion,
  runTransaction
} from "firebase/firestore";
import { db, auth } from "./firebase";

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

function attachDeletedMetadata(fullList) {
  const activeList = fullList.filter((item) => !item.excluido);
  Object.defineProperty(activeList, "allWithDeleted", {
    value: fullList,
    enumerable: false
  });
  return activeList;
}

export async function restoreDeletedDocument(collectionName, id, label = "Registro") {
  const actor = getAuditActor();
  const docRef = doc(db, collectionName, id);
  return await updateDoc(docRef, {
    excluido: false,
    restauradoEm: serverTimestamp(),
    restauradoPor: actor.email,
    atualizadoEm: serverTimestamp(),
    atualizadoPor: actor.email,
    historicoLogs: arrayUnion(
      buildLogEntry("RESTAURACAO", `${label} restaurado da lixeira`)
    )
  });
}

// --- CATEGORIAS ---
export function subscribeCategories(callback, onError) {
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
    callback(attachDeletedMetadata(list));
  }, (error) => {
    console.error("Erro ao escutar Categorias:", error);
    onError?.(error);
  });
}

export async function addCategory(nome) {
  const actor = getAuditActor();
  return await addDoc(collection(db, "Categorias"), {
    Nome: nome,
    nome: nome,
    excluido: false,
    criadoEm: serverTimestamp(),
    atualizadoEm: serverTimestamp(),
    criadoPor: actor.email,
    criadoPorUid: actor.uid,
    atualizadoPor: actor.email,
    historicoLogs: [
      buildLogEntry("CRIACAO", `Categoria "${nome}" criada`)
    ]
  });
}

export async function updateCategory(id, nome, oldNome = null) {
  const actor = getAuditActor();
  const docRef = doc(db, "Categorias", id);
  const diff = oldNome && oldNome !== nome ? { nome: { de: oldNome, para: nome } } : { nome: { para: nome } };
  return await updateDoc(docRef, {
    Nome: nome,
    nome: nome,
    atualizadoEm: serverTimestamp(),
    atualizadoPor: actor.email,
    historicoLogs: arrayUnion(
      buildLogEntry("EDICAO", `Categoria renomeada para "${nome}"`, diff)
    )
  });
}

export async function deleteCategory(id) {
  const actor = getAuditActor();
  const docRef = doc(db, "Categorias", id);
  return await updateDoc(docRef, {
    excluido: true,
    excluidoEm: serverTimestamp(),
    excluidoPor: actor.email,
    excluidoPorUid: actor.uid,
    atualizadoEm: serverTimestamp(),
    atualizadoPor: actor.email,
    historicoLogs: arrayUnion(
      buildLogEntry("EXCLUSAO", "Categoria excluída em tela (soft delete)")
    )
  });
}

// --- COLEÇÕES ---
export function subscribeCollections(callback, onError) {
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
    callback(attachDeletedMetadata(list));
  }, (error) => {
    console.error("Erro ao escutar Coleções:", error);
    onError?.(error);
  });
}

export async function addCollectionDoc(nome) {
  const actor = getAuditActor();
  return await addDoc(collection(db, "Colecoes"), {
    Nome: nome,
    nome: nome,
    excluido: false,
    criadoEm: serverTimestamp(),
    atualizadoEm: serverTimestamp(),
    criadoPor: actor.email,
    criadoPorUid: actor.uid,
    atualizadoPor: actor.email,
    historicoLogs: [
      buildLogEntry("CRIACAO", `Coleção "${nome}" criada`)
    ]
  });
}

export async function updateCollectionDoc(id, nome, oldNome = null) {
  const actor = getAuditActor();
  const docRef = doc(db, "Colecoes", id);
  const diff = oldNome && oldNome !== nome ? { nome: { de: oldNome, para: nome } } : { nome: { para: nome } };
  return await updateDoc(docRef, {
    Nome: nome,
    nome: nome,
    atualizadoEm: serverTimestamp(),
    atualizadoPor: actor.email,
    historicoLogs: arrayUnion(
      buildLogEntry("EDICAO", `Coleção renomeada para "${nome}"`, diff)
    )
  });
}

export async function deleteCollectionDoc(id) {
  const actor = getAuditActor();
  const docRef = doc(db, "Colecoes", id);
  return await updateDoc(docRef, {
    excluido: true,
    excluidoEm: serverTimestamp(),
    excluidoPor: actor.email,
    excluidoPorUid: actor.uid,
    atualizadoEm: serverTimestamp(),
    atualizadoPor: actor.email,
    historicoLogs: arrayUnion(
      buildLogEntry("EXCLUSAO", "Coleção excluída em tela (soft delete)")
    )
  });
}

// --- ORIGENS (COLEÇÃO FIRESTORE LEGADA: EVENTOS) ---
export function subscribeEvents(callback, onError) {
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
    callback(attachDeletedMetadata(list));
  }, (error) => {
    console.error("Erro ao escutar Origens:", error);
    onError?.(error);
  });
}

export async function addEvent(nome, depositoId = null) {
  const actor = getAuditActor();
  return await addDoc(collection(db, "Eventos"), {
    nome: nome,
    depositoId: depositoId || null,
    excluido: false,
    criadoEm: serverTimestamp(),
    atualizadoEm: serverTimestamp(),
    criadoPor: actor.email,
    criadoPorUid: actor.uid,
    atualizadoPor: actor.email,
    historicoLogs: [
      buildLogEntry("CRIACAO", `Origem "${nome}" criada`, { nome, depositoId: depositoId || null })
    ]
  });
}

export async function updateEvent(id, nome, depositoId) {
  const actor = getAuditActor();
  const docRef = doc(db, "Eventos", id);
  const payload = {
    nome: nome,
    atualizadoEm: serverTimestamp(),
    atualizadoPor: actor.email
  };
  const diff = { nome };
  if (depositoId !== undefined) {
    payload.depositoId = depositoId || null;
    diff.depositoId = depositoId || null;
  }
  payload.historicoLogs = arrayUnion(
    buildLogEntry("EDICAO", `Origem atualizada para "${nome}"`, diff)
  );
  return await updateDoc(docRef, payload);
}

export async function setEventDeposit(eventId, depositoId) {
  const actor = getAuditActor();
  const docRef = doc(db, "Eventos", eventId);
  return await updateDoc(docRef, {
    depositoId: depositoId || null,
    atualizadoEm: serverTimestamp(),
    atualizadoPor: actor.email,
    historicoLogs: arrayUnion(
      buildLogEntry("EDICAO_DEPOSITO", `Depósito vinculado alterado`, { depositoId: depositoId || null })
    )
  });
}

export async function deleteEvent(id) {
  const actor = getAuditActor();
  const docRef = doc(db, "Eventos", id);
  return await updateDoc(docRef, {
    excluido: true,
    excluidoEm: serverTimestamp(),
    excluidoPor: actor.email,
    excluidoPorUid: actor.uid,
    atualizadoEm: serverTimestamp(),
    atualizadoPor: actor.email,
    historicoLogs: arrayUnion(
      buildLogEntry("EXCLUSAO", "Origem excluída em tela (soft delete)")
    )
  });
}

// --- DEPÓSITOS / MULTI-CDS ---
export function subscribeDeposits(callback, onError) {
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
    callback(attachDeletedMetadata(list));
  }, (error) => {
    console.error("Erro ao escutar Depósitos:", error);
    onError?.(error);
  });
}

export async function addDeposit(data) {
  const actor = getAuditActor();
  const nome = typeof data === 'string' ? data : (data.nome || "");
  const descricao = typeof data === 'object' ? (data.descricao || "") : "";
  const padrao = typeof data === 'object' ? Boolean(data.padrao) : false;

  return await addDoc(collection(db, "Depositos"), {
    nome: nome.trim(),
    descricao: descricao.trim(),
    padrao: padrao,
    excluido: false,
    criadoEm: serverTimestamp(),
    atualizadoEm: serverTimestamp(),
    criadoPor: actor.email,
    criadoPorUid: actor.uid,
    atualizadoPor: actor.email,
    historicoLogs: [
      buildLogEntry("CRIACAO", `Depósito "${nome.trim()}" criado`, { nome: nome.trim(), padrao })
    ]
  });
}

export async function updateDeposit(id, data) {
  const actor = getAuditActor();
  const docRef = doc(db, "Depositos", id);
  const payload = {
    atualizadoEm: serverTimestamp(),
    atualizadoPor: actor.email
  };
  const diff = {};
  if (data.nome !== undefined) {
    payload.nome = data.nome.trim();
    diff.nome = payload.nome;
  }
  if (data.descricao !== undefined) {
    payload.descricao = data.descricao.trim();
    diff.descricao = payload.descricao;
  }
  if (data.padrao !== undefined) {
    payload.padrao = Boolean(data.padrao);
    diff.padrao = payload.padrao;
  }
  payload.historicoLogs = arrayUnion(
    buildLogEntry("EDICAO", `Depósito atualizado`, diff)
  );

  return await updateDoc(docRef, payload);
}

export async function deleteDeposit(id) {
  const actor = getAuditActor();
  const docRef = doc(db, "Depositos", id);
  return await updateDoc(docRef, {
    excluido: true,
    excluidoEm: serverTimestamp(),
    excluidoPor: actor.email,
    excluidoPorUid: actor.uid,
    atualizadoEm: serverTimestamp(),
    atualizadoPor: actor.email,
    historicoLogs: arrayUnion(
      buildLogEntry("EXCLUSAO", "Depósito excluído em tela (soft delete)")
    )
  });
}

// --- PRODUTOS ---
export function subscribeProducts(callback, onError) {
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
    callback(attachDeletedMetadata(list));
  }, (error) => {
    console.error("Erro ao escutar Produtos:", error);
    onError?.(error);
  });
}

export async function addProduct(product) {
  const actor = getAuditActor();
  const precoFinal = Math.round(Number(product.preco) * 100) / 100;
  const precoCustoFinal = Math.round(Number(product.precoCusto || 0) * 100) / 100;
  const estoqueInicial = Number(product.estoque || 0);

  const payload = {
    nome: product.nome,
    preco: precoFinal,
    precoCusto: precoCustoFinal,
    categoria: product.categoriaId || "",
    fotoUrl: product.fotoUrl || "",
    ativo: (product.ativo === null || product.ativo === undefined || product.ativo === '') ? null : (product.ativo !== false),
    estoque: estoqueInicial,
    estoquePorDeposito: product.estoquePorDeposito || {},
    excluido: false,
    criadoEm: serverTimestamp(),
    atualizadoEm: serverTimestamp(),
    criadoPor: actor.email,
    criadoPorUid: actor.uid,
    atualizadoPor: actor.email,
    historicoLogs: [
      buildLogEntry("CRIACAO", `Produto "${product.nome}" criado (R$ ${precoFinal.toFixed(2)} | Est: ${estoqueInicial})`, {
        nome: product.nome,
        preco: precoFinal,
        precoCusto: precoCustoFinal,
        estoque: estoqueInicial,
        categoriaId: product.categoriaId || "",
        colecaoId: product.colecaoId || ""
      })
    ]
  };

  // Se houver colecaoId, salva como DocumentReference (tipo Reference no Firebase)
  if (product.colecaoId) {
    payload.colecao = doc(db, "Colecoes", product.colecaoId);
  } else {
    payload.colecao = null;
  }

  return await addDoc(collection(db, "Produtos"), payload);
}

export async function updateProduct(id, product, previousProduct = null) {
  const actor = getAuditActor();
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
    atualizadoPor: actor.email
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

  const diff = {};
  const changesSummary = [];

  if (previousProduct) {
    if (previousProduct.nome !== product.nome) {
      diff.nome = { de: previousProduct.nome, para: product.nome };
      changesSummary.push(`nome: "${previousProduct.nome}" -> "${product.nome}"`);
    }
    if (Number(previousProduct.preco) !== precoFinal) {
      diff.preco = { de: Number(previousProduct.preco), para: precoFinal };
      changesSummary.push(`preço: R$ ${Number(previousProduct.preco).toFixed(2)} -> R$ ${precoFinal.toFixed(2)}`);
    }
    if (Number(previousProduct.precoCusto || 0) !== precoCustoFinal) {
      diff.precoCusto = { de: Number(previousProduct.precoCusto || 0), para: precoCustoFinal };
      changesSummary.push(`custo: R$ ${Number(previousProduct.precoCusto || 0).toFixed(2)} -> R$ ${precoCustoFinal.toFixed(2)}`);
    }
    if ((previousProduct.categoriaId || "") !== (product.categoriaId || "")) {
      diff.categoriaId = { de: previousProduct.categoriaId || "", para: product.categoriaId || "" };
      changesSummary.push(`categoria alterada`);
    }
    if ((previousProduct.colecaoId || "") !== (product.colecaoId || "")) {
      diff.colecaoId = { de: previousProduct.colecaoId || "", para: product.colecaoId || "" };
      changesSummary.push(`coleção alterada`);
    }
    if (product.estoque !== undefined && Number(previousProduct.estoque) !== Number(product.estoque)) {
      diff.estoque = { de: Number(previousProduct.estoque), para: Number(product.estoque) };
      changesSummary.push(`estoque: ${previousProduct.estoque} -> ${product.estoque}`);
    }
  } else {
    diff.preco = precoFinal;
    diff.precoCusto = precoCustoFinal;
    if (product.estoque !== undefined) diff.estoque = Number(product.estoque);
  }

  const logAction = diff.preco ? "MUDANCA_PRECO_PRODUTO" : "EDICAO";
  const logDesc = changesSummary.length > 0
    ? `Edição (${changesSummary.join(", ")})`
    : `Produto "${product.nome}" editado (R$ ${precoFinal.toFixed(2)})`;

  payload.historicoLogs = arrayUnion(buildLogEntry(logAction, logDesc, diff));

  return await updateDoc(docRef, payload);
}

export async function toggleProductActive(id, currentStatus) {
  const actor = getAuditActor();
  const docRef = doc(db, "Produtos", id);
  const newStatus = !currentStatus;
  return await updateDoc(docRef, {
    ativo: newStatus,
    atualizadoEm: serverTimestamp(),
    atualizadoPor: actor.email,
    historicoLogs: arrayUnion(
      buildLogEntry("STATUS", newStatus ? "Produto ativado no PDV" : "Produto ocultado no PDV", {
        ativo: { de: Boolean(currentStatus), para: newStatus }
      })
    )
  });
}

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

export async function deleteProduct(id) {
  const actor = getAuditActor();
  const docRef = doc(db, "Produtos", id);
  return await updateDoc(docRef, {
    excluido: true,
    excluidoEm: serverTimestamp(),
    excluidoPor: actor.email,
    excluidoPorUid: actor.uid,
    atualizadoEm: serverTimestamp(),
    atualizadoPor: actor.email,
    historicoLogs: arrayUnion(
      buildLogEntry("EXCLUSAO", "Produto excluído em tela (soft delete)")
    )
  });
}

// --- VENDAS ---
export function subscribeSales(callback, onError) {
  const colRef = collection(db, "Vendas");
  const q = query(colRef, orderBy("criadoEm", "desc"));
  const entregar = (snapshot) => callback(attachDeletedMetadata(snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }))));
  // M8: a escuta de reserva (sem ordenação) é cancelada junto com a principal e também avisa o erro.
  let cancelarReserva = null;
  const cancelar = onSnapshot(q, entregar, (error) => {
    console.warn("Fallback ao escutar Vendas:", error);
    cancelarReserva = onSnapshot(colRef, entregar, (erroReserva) => {
      console.error("Erro ao escutar Vendas:", erroReserva);
      onError?.(erroReserva);
    });
  });
  return () => {
    cancelar();
    cancelarReserva?.();
  };
}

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
export function subscribePriceRules(callback, onError) {
  const colRef = collection(db, "RegrasPreco");
  return onSnapshot(colRef, (snapshot) => {
    const list = snapshot.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data()
    }));
    callback(attachDeletedMetadata(list));
  }, (error) => {
    console.error("Erro ao escutar Regras de Preço:", error);
    onError?.(error);
  });
}

export async function addPriceRule(ruleData) {
  const actor = getAuditActor();
  return await addDoc(collection(db, "RegrasPreco"), {
    ...ruleData,
    excluido: false,
    ativo: ruleData.ativo !== undefined ? ruleData.ativo : true,
    criadoPor: actor.email,
    criadoPorUid: actor.uid,
    atualizadoPor: actor.email,
    criadoEm: serverTimestamp(),
    atualizadoEm: serverTimestamp(),
    historicoLogs: [
      buildLogEntry("CRIACAO", `Regra de preço criada para origem "${ruleData.origemNome || ruleData.origemId || ''}"`)
    ]
  });
}

export async function updatePriceRule(id, ruleData) {
  const actor = getAuditActor();
  const docRef = doc(db, "RegrasPreco", id);
  return await updateDoc(docRef, {
    ...ruleData,
    atualizadoEm: serverTimestamp(),
    atualizadoPor: actor.email,
    historicoLogs: arrayUnion(
      buildLogEntry(
        "EDICAO",
        `Regra de preço "${ruleData.origemNome || id}" atualizada`,
        {
          comissaoPadrao: ruleData.comissaoPadrao,
          descontoPadrao: ruleData.descontoPadrao,
          qtdCategoriasCustom: Object.keys(ruleData.precosPorCategoria || {}).length,
          qtdColecoesCustom: Object.keys(ruleData.precosPorColecao || {}).length,
          qtdProdutosCustom: Object.keys(ruleData.precosPorProduto || {}).length
        }
      )
    )
  });
}

export async function togglePriceRuleActive(id, currentActive) {
  const actor = getAuditActor();
  const docRef = doc(db, "RegrasPreco", id);
  const newStatus = !currentActive;
  return await updateDoc(docRef, {
    ativo: newStatus,
    atualizadoEm: serverTimestamp(),
    atualizadoPor: actor.email,
    historicoLogs: arrayUnion(
      buildLogEntry("STATUS", newStatus ? "Regra de preço ativada" : "Regra de preço pausada", {
        ativo: { de: Boolean(currentActive), para: newStatus }
      })
    )
  });
}

export async function deletePriceRule(id) {
  const actor = getAuditActor();
  const docRef = doc(db, "RegrasPreco", id);
  return await updateDoc(docRef, {
    excluido: true,
    ativo: false,
    excluidoEm: serverTimestamp(),
    excluidoPor: actor.email,
    excluidoPorUid: actor.uid,
    atualizadoEm: serverTimestamp(),
    atualizadoPor: actor.email,
    historicoLogs: arrayUnion(
      buildLogEntry("EXCLUSAO", "Regra de preço excluída em tela (soft delete)")
    )
  });
}

// Helper detalhado: Obter preço efetivo e a origem exata do preço aplicado
export function getEffectiveProductPriceDetails(product, priceRule) {
  if (!product) {
    return {
      precoEfetivo: 0,
      precoOriginal: 0,
      origemPreco: "TABELA_PADRAO",
      regraPrecoId: null,
      regraPrecoNome: null
    };
  }
  const basePrice = typeof product.preco === 'number' ? product.preco : (Number(product.preco) || 0);
  if (!priceRule || priceRule.ativo === false) {
    return {
      precoEfetivo: basePrice,
      precoOriginal: basePrice,
      origemPreco: "TABELA_PADRAO",
      regraPrecoId: null,
      regraPrecoNome: null
    };
  }

  // 1. Prioridade Máxima: Preço específico configurado para este produto
  if (priceRule.precosPorProduto && priceRule.precosPorProduto[product.id] !== undefined) {
    const custom = Number(priceRule.precosPorProduto[product.id]);
    if (!isNaN(custom) && custom >= 0) {
      return {
        precoEfetivo: custom,
        precoOriginal: basePrice,
        origemPreco: "REGRA_ORIGEM_PRODUTO",
        regraPrecoId: priceRule.id || null,
        regraPrecoNome: priceRule.origemNome || null
      };
    }
  }

  // 2. Segunda Prioridade: Preço padrão configurado para a coleção do produto
  if (product.colecaoId && priceRule.precosPorColecao && priceRule.precosPorColecao[product.colecaoId] !== undefined) {
    const custom = Number(priceRule.precosPorColecao[product.colecaoId]);
    if (!isNaN(custom) && custom >= 0) {
      return {
        precoEfetivo: custom,
        precoOriginal: basePrice,
        origemPreco: "REGRA_ORIGEM_COLECAO",
        regraPrecoId: priceRule.id || null,
        regraPrecoNome: priceRule.origemNome || null
      };
    }
  }

  // 3. Terceira Prioridade: Preço padrão configurado para a categoria do produto
  if (product.categoriaId && priceRule.precosPorCategoria && priceRule.precosPorCategoria[product.categoriaId] !== undefined) {
    const custom = Number(priceRule.precosPorCategoria[product.categoriaId]);
    if (!isNaN(custom) && custom >= 0) {
      return {
        precoEfetivo: custom,
        precoOriginal: basePrice,
        origemPreco: "REGRA_ORIGEM_CATEGORIA",
        regraPrecoId: priceRule.id || null,
        regraPrecoNome: priceRule.origemNome || null
      };
    }
  }

  // Se nenhuma regra se aplicar, retorna o preço original de venda do produto
  return {
    precoEfetivo: basePrice,
    precoOriginal: basePrice,
    origemPreco: "TABELA_PADRAO",
    regraPrecoId: null,
    regraPrecoNome: null
  };
}

// Helper: Obter preço efetivo do produto considerando regras da origem
export function getEffectiveProductPrice(product, priceRule) {
  return getEffectiveProductPriceDetails(product, priceRule).precoEfetivo;
}

// --- PROMOÇÕES E DESCONTOS POR QUANTIDADE ---
export function subscribePromotions(callback, onError) {
  const colRef = collection(db, "Promocoes");
  return onSnapshot(colRef, (snapshot) => {
    const list = snapshot.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data()
    }));
    list.sort((a, b) => {
      const activeA = a.ativo !== false ? 1 : 0;
      const activeB = b.ativo !== false ? 1 : 0;
      if (activeA !== activeB) return activeB - activeA;
      return (a.nome || '').localeCompare(b.nome || '', 'pt-BR', { sensitivity: 'base' });
    });
    callback(attachDeletedMetadata(list));
  }, (error) => {
    console.error("Erro ao escutar Promoções:", error);
    onError?.(error);
  });
}

export async function addPromotion(promoData) {
  const actor = getAuditActor();
  return await addDoc(collection(db, "Promocoes"), {
    ...promoData,
    excluido: false,
    ativo: promoData.ativo !== undefined ? promoData.ativo : true,
    criadoPor: actor.email,
    criadoPorUid: actor.uid,
    atualizadoPor: actor.email,
    criadoEm: serverTimestamp(),
    atualizadoEm: serverTimestamp(),
    historicoLogs: [
      buildLogEntry("CRIACAO", `Promoção "${promoData.nome || ''}" criada`, {
        nome: promoData.nome,
        tipoAlvo: promoData.tipoAlvo,
        quantidadeMinima: promoData.quantidadeMinima,
        valorDesconto: promoData.valorDesconto,
        tipoDesconto: promoData.tipoDesconto
      })
    ]
  });
}

export async function updatePromotion(id, promoData) {
  const actor = getAuditActor();
  const docRef = doc(db, "Promocoes", id);
  return await updateDoc(docRef, {
    ...promoData,
    atualizadoEm: serverTimestamp(),
    atualizadoPor: actor.email,
    historicoLogs: arrayUnion(
      buildLogEntry("EDICAO", `Promoção "${promoData.nome || id}" atualizada`, {
        nome: promoData.nome,
        tipoAlvo: promoData.tipoAlvo,
        quantidadeMinima: promoData.quantidadeMinima,
        valorDesconto: promoData.valorDesconto,
        tipoDesconto: promoData.tipoDesconto
      })
    )
  });
}

export async function togglePromotionActive(id, currentActive) {
  const actor = getAuditActor();
  const docRef = doc(db, "Promocoes", id);
  const newStatus = !currentActive;
  return await updateDoc(docRef, {
    ativo: newStatus,
    atualizadoEm: serverTimestamp(),
    atualizadoPor: actor.email,
    historicoLogs: arrayUnion(
      buildLogEntry("STATUS", newStatus ? "Promoção ativada" : "Promoção pausada", {
        ativo: { de: Boolean(currentActive), para: newStatus }
      })
    )
  });
}

export async function deletePromotion(id) {
  const actor = getAuditActor();
  const docRef = doc(db, "Promocoes", id);
  return await updateDoc(docRef, {
    excluido: true,
    ativo: false,
    excluidoEm: serverTimestamp(),
    excluidoPor: actor.email,
    excluidoPorUid: actor.uid,
    atualizadoEm: serverTimestamp(),
    atualizadoPor: actor.email,
    historicoLogs: arrayUnion(
      buildLogEntry("EXCLUSAO", "Promoção excluída em tela (soft delete)")
    )
  });
}

// --- DESCONTOS E TAXAS POR FORMA DE PAGAMENTO ---
export function subscribePaymentDiscounts(callback, onError) {
  const docRef = doc(db, "Configuracoes", "formasPagamento");
  return onSnapshot(docRef, (docSnap) => {
    if (docSnap.exists()) {
      callback(docSnap.data() || {});
    } else {
      callback({
        pix: { ativo: false, tipo: 'pct', valor: 0 },
        dinheiro: { ativo: false, tipo: 'pct', valor: 0 },
        debito: { ativo: false, tipo: 'pct', valor: 0 },
        credito: { ativo: false, tipo: 'pct', valor: 0 }
      });
    }
  }, (error) => {
    console.error("Erro ao escutar descontos de formas de pagamento:", error);
    onError?.(error);
  });
}

export async function savePaymentDiscounts(discountsData) {
  const actor = getAuditActor();
  const docRef = doc(db, "Configuracoes", "formasPagamento");
  const { historicoLogs: _ignore, ...cleanData } = discountsData || {};
  return await setDoc(docRef, {
    ...cleanData,
    atualizadoEm: serverTimestamp(),
    atualizadoPor: actor.email,
    historicoLogs: arrayUnion(
      buildLogEntry("EDICAO", "Configurações de taxas e descontos por forma de pagamento atualizadas", cleanData)
    )
  }, { merge: true });
}

// Helper: Cálculo de Descontos Promocionais no Carrinho
export function calculateCartPromotions(cart = [], promotions = [], currentEventId = '', categories = [], products = []) {
  if (!cart || cart.length === 0 || !promotions || promotions.length === 0) {
    return { totalDiscount: 0, appliedPromotions: [] };
  }

  const activePromos = promotions.filter(p => p.ativo !== false);
  let totalDiscount = 0;
  const appliedPromotions = [];

  activePromos.forEach(promo => {
    // Verifica se a promoção é restrita a origens específicas
    if (promo.origemIds && promo.origemIds.length > 0 && !promo.origemIds.includes('todas')) {
      if (!currentEventId || !promo.origemIds.includes(currentEventId)) {
        return;
      }
    }

    const tipoAlvo = promo.tipoAlvo || 'categoria'; // 'categoria', 'colecao', 'produto', 'geral'
    const alvoIds = Array.isArray(promo.alvoIds) ? promo.alvoIds : [];
    const minQty = Math.max(1, Number(promo.quantidadeMinima) || 1);
    const modo = promo.modoAplicacao || 'lote'; // 'lote' (a cada X) ou 'atingiu' (a partir de X)
    const tipoDesc = promo.tipoDesconto || 'val'; // 'val' ou 'pct'
    const valorDesc = Number(promo.valorDesconto) || 0;

    if (valorDesc <= 0) return;

    // Filtra itens do carrinho aplicáveis
    let matchingItems = [];
    if (tipoAlvo === 'geral') {
      matchingItems = cart;
    } else if (tipoAlvo === 'categoria') {
      matchingItems = cart.filter(it => alvoIds.includes(it.categoriaId));
    } else if (tipoAlvo === 'colecao') {
      matchingItems = cart.filter(it => alvoIds.includes(it.colecaoId));
    } else if (tipoAlvo === 'produto') {
      matchingItems = cart.filter(it => alvoIds.includes(it.produtoId));
    }

    const totalQty = matchingItems.reduce((acc, it) => acc + (Number(it.quantidade) || 0), 0);
    const matchingSubtotal = matchingItems.reduce((acc, it) => acc + (Number(it.subtotal) || 0), 0);

    if (totalQty < minQty) return;

    let discount = 0;
    let multiplier = 1;

    if (modo === 'lote') {
      multiplier = Math.floor(totalQty / minQty);
      if (multiplier <= 0) return;

      if (tipoDesc === 'val') {
        discount = multiplier * valorDesc;
      } else {
        const fraction = (minQty * multiplier) / totalQty;
        discount = (matchingSubtotal * fraction) * (valorDesc / 100);
      }
    } else {
      if (tipoDesc === 'val') {
        discount = valorDesc;
      } else {
        discount = matchingSubtotal * (valorDesc / 100);
      }
    }

    discount = Math.min(matchingSubtotal, discount);
    discount = Math.round(discount * 100) / 100;

    if (discount > 0) {
      totalDiscount += discount;
      appliedPromotions.push({
        id: promo.id,
        nome: promo.nome,
        discount,
        matchingQty: totalQty,
        multiplier
      });
    }
  });

  return { totalDiscount: Math.round(totalDiscount * 100) / 100, appliedPromotions };
}

// --- IMAGENS / STORAGE ---
export { convertImageToWebP } from "./storageService";
