// O cache do Firestore no aparelho (F4-T06.b; plano §4.6, passo 5). Esperar os envios: `waitForPendingWrites`, com
// prazo (sem rede, ele só termina quando a rede volta). Limpar: `terminate` e `clearIndexedDbPersistence` na instância
// atual, e a raiz de composição cria uma instância nova (`recriar`) antes de carregar dados da conta nova.
import { clearIndexedDbPersistence, terminate, waitForPendingWrites, type Firestore } from 'firebase/firestore';

import type { CacheDoAparelho } from '../../aplicacao/aparelho';
import { erroApp, falha, sucesso } from '../../dominio/erros';

export interface ClienteRecriavel {
  /** A instância em uso (criada na 1ª vez que é pedida). */
  atual(): Firestore;
  /** Descarta a instância encerrada: a próxima chamada a `atual` cria outra. */
  recriar(): void;
}

export function criarCacheDoFirestore(cliente: ClienteRecriavel): CacheDoAparelho {
  return {
    esperarEnvios(prazoMs) {
      let prazo: ReturnType<typeof setTimeout> | undefined;
      const esgotou = new Promise<boolean>((resolver) => {
        prazo = setTimeout(() => resolver(false), prazoMs);
      });
      const enviados = waitForPendingWrites(cliente.atual()).then(
        () => true,
        () => false,
      );
      return Promise.race([enviados, esgotou]).finally(() => clearTimeout(prazo));
    },
    async limpar() {
      const db = cliente.atual();
      try {
        await terminate(db);
      } catch (causa) {
        return falha(erroApp('erro.inesperado', { causa }));
      }
      // Encerrada, a instância não serve mais: a próxima é nova, mesmo se a limpeza falhar.
      cliente.recriar();
      try {
        await clearIndexedDbPersistence(db);
        return sucesso(undefined);
      } catch (causa) {
        // `failed-precondition`: outra aba do app ainda usa o cache.
        const emUso = (causa as { code?: string } | null)?.code === 'failed-precondition';
        return falha(erroApp(emUso ? 'aparelho.cacheEmUso' : 'erro.inesperado', { causa }));
      }
    },
  };
}
