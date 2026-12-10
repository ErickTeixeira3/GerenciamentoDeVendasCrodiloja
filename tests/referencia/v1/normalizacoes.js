// Cópia literal das normalizações dos `subscribe*` de `src/services/firestoreService.js` no commit 453b4a6
// (F3-T02, R-0061): a referência do teste diferencial dos mappers v1. Não editar.

export const categoria = (docSnap) => ({
  id: docSnap.id,
  ...docSnap.data(),
  // Normaliza para 'nome' mesmo se no banco tiver 'Nome'
  nome: docSnap.data().nome || docSnap.data().Nome || "Sem Nome"
});

export const evento = (docSnap) => ({
  id: docSnap.id,
  ...docSnap.data(),
  nome: docSnap.data().nome || docSnap.data().Nome || "Origem sem nome",
  depositoId: docSnap.data().depositoId || null
});

export const deposito = (docSnap) => {
  const data = docSnap.data();
  return {
    id: docSnap.id,
    ...data,
    nome: data.nome || data.Nome || "Depósito sem nome",
    descricao: data.descricao || "",
    padrao: Boolean(data.padrao)
  };
};

export const ordemDosDepositos = (a, b) => {
  if (a.padrao && !b.padrao) return -1;
  if (!a.padrao && b.padrao) return 1;
  return (a.nome || "").localeCompare(b.nome || "", "pt-BR", { sensitivity: "base" });
};

export const produto = (docSnap) => {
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
};

export const ordemPorNome = (a, b) => (a.nome || "").localeCompare(b.nome || "", "pt-BR", { sensitivity: "base" });

export const ordemDasPromocoes = (a, b) => {
  const activeA = a.ativo !== false ? 1 : 0;
  const activeB = b.ativo !== false ? 1 : 0;
  if (activeA !== activeB) return activeB - activeA;
  return (a.nome || '').localeCompare(b.nome || '', 'pt-BR', { sensitivity: 'base' });
};

export function attachDeletedMetadata(fullList) {
  const activeList = fullList.filter((item) => !item.excluido);
  Object.defineProperty(activeList, "allWithDeleted", {
    value: fullList,
    enumerable: false
  });
  return activeList;
}
