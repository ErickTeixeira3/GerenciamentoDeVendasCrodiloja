// A cópia `situacaoLojas` da empresa nos lotes de teste das regras v2 (F12-T01, D-89): a loja criada ou com a situação
// mudada vai junto com a cópia na empresa, como o app grava (`criarLoja` e `encerrarLoja` do módulo `empresa`).
import type { Firestore, WriteBatch } from 'firebase/firestore';

import { A, escreverEntidade, semente } from './suporte';

/** A cópia `situacaoLojas` da empresa da semente, com a mudança, no mesmo lote (a auditoria `Empresa-{id}-2`). */
export function escreverSituacaoNaEmpresa(
  lote: WriteBatch,
  db: Firestore,
  uid: string,
  mudanca: Record<string, string>,
): void {
  const anterior = semente()[`Empresas/${A}`] as Record<string, unknown>;
  escreverEntidade(lote, db, {
    uid,
    caminho: `Empresas/${A}`,
    entidade: 'Empresa',
    id: A,
    lojaId: null,
    dados: { situacaoLojas: { ...(anterior['situacaoLojas'] as Record<string, string>), ...mudanca } },
    anterior,
  });
}
