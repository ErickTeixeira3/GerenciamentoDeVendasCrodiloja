// Adaptadores das portas comuns (F3-T09; D-72): relógio, ids e armazenamento no aparelho, no navegador e em memória.
import type { ArmazenamentoLocal } from '../aplicacao/armazenamentoLocal';
import type { GeradorDeId, Relogio } from '../aplicacao/portas';

export const RELOGIO_DO_SISTEMA: Relogio = { agora: () => new Date() };

/** Relógio dos testes: começa na data dada e só anda quando mandado. */
export function criarRelogioManual(inicio: Date): Relogio & { avancar(ms: number): void } {
  let agora = inicio.getTime();
  return {
    agora: () => new Date(agora),
    avancar: (ms) => {
      agora += ms;
    },
  };
}

const ALFABETO = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const TAMANHO_DO_ID = 20;

/** Ids como os automáticos do Firestore: 20 caracteres alfanuméricos, sorteados sem viés. */
export function criarGeradorAleatorio(
  sortear: (bytes: Uint8Array<ArrayBuffer>) => Uint8Array = (bytes) => crypto.getRandomValues(bytes),
): GeradorDeId {
  const limite = 256 - (256 % ALFABETO.length);
  return {
    novoId() {
      let id = '';
      while (id.length < TAMANHO_DO_ID) {
        for (const byte of sortear(new Uint8Array(40))) {
          if (byte < limite && id.length < TAMANHO_DO_ID) id += ALFABETO.charAt(byte % ALFABETO.length);
        }
      }
      return id;
    },
  };
}

/** Ids previsíveis dos testes: `prefixo-1`, `prefixo-2`… */
export function criarGeradorSequencial(prefixo = 'id'): GeradorDeId {
  let n = 0;
  return { novoId: () => `${prefixo}-${++n}` };
}

/** O `localStorage` do navegador (em memória se indisponível, ex.: Node). Falha de leitura vira `null`; falha de gravação é ignorada. */
export function criarArmazenamentoDoNavegador(
  storage: Storage | undefined = globalThis.localStorage,
): ArmazenamentoLocal {
  if (!storage) return criarArmazenamentoEmMemoria();
  return {
    ler(chave) {
      try {
        return storage.getItem(chave);
      } catch {
        return null;
      }
    },
    gravar(chave, valor) {
      try {
        storage.setItem(chave, valor);
      } catch (erro) {
        console.warn('Não foi possível guardar no aparelho:', erro);
      }
    },
    remover: (chave) => storage.removeItem(chave),
    chaves: () => Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter((c) => c !== null),
  };
}

export function criarArmazenamentoEmMemoria(inicial: Readonly<Record<string, string>> = {}): ArmazenamentoLocal {
  const mapa = new Map(Object.entries(inicial));
  return {
    ler: (chave) => mapa.get(chave) ?? null,
    gravar: (chave, valor) => {
      mapa.set(chave, valor);
    },
    remover: (chave) => {
      mapa.delete(chave);
    },
    chaves: () => [...mapa.keys()],
  };
}
