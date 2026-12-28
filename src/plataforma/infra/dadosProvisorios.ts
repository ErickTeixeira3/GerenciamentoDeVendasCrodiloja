// Dados provisórios (F14-T01; AF-26, D-100): o que o aparelho mostra sem a confirmação do servidor. Pode estar
// incompleto: com gravação pendente, a hora do servidor chega `null`; e um `merge` (os contadores, D-74) num documento
// que o aparelho nunca baixou fica no cache só com os campos gravados, mesmo depois de confirmado, até o documento vir
// do servidor. O leitor do Firestore marca os dados com gravação pendente ou vindos do cache, e a leitura conferida não
// os julga pelo esquema: só converte. Julga o que o servidor entregou (o servidor confere cada gravação pelas regras).
import type { Dados } from '../aplicacao/unidadeDeTrabalho';

const PROVISORIOS = new WeakSet<object>();

interface Snapshot {
  data(): unknown;
  /** Sempre presente no SDK; os snapshots falsos dos testes podem não ter. */
  readonly metadata?: { readonly hasPendingWrites: boolean; readonly fromCache: boolean };
}

/** Os dados do snapshot, marcados quando não vieram confirmados do servidor. */
export function dadosDoSnapshot(snap: Snapshot): Dados {
  const dados = (snap.data() ?? {}) as Dados;
  if (snap.metadata?.hasPendingWrites || snap.metadata?.fromCache) PROVISORIOS.add(dados);
  return dados;
}

/** Os dados vieram do cache do aparelho ou têm gravação ainda não confirmada pelo servidor? */
export const saoProvisorios = (dados: Dados): boolean => PROVISORIOS.has(dados);
