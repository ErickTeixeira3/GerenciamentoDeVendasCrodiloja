// Leitura dos dados da sessão (F3-T03; D-72): ouvir coleções e documentos e ler do cache do aparelho, sem rede.
// Os repositórios dos módulos leem por aqui; os adaptadores são o Firestore (`onSnapshot`, `getDocFromCache`) e a
// memória dos testes. Um listener entrega os estados carregando, pronto e erro (`ouvirComEstado`).
import {
  collection,
  doc,
  getDoc,
  getDocFromCache,
  getDocsFromCache,
  onSnapshot,
  orderBy,
  query,
  type Firestore,
} from 'firebase/firestore';

import type { ErroApp } from '../dominio/erros';
import type { Alvo, Dados } from '../aplicacao/unidadeDeTrabalho';
import type { CaminhosDeLeitura } from '../tenancy/caminhos';
import { erroDoFirebase } from './firebase/erros';
import type { BancoEmMemoria } from './unidadeDeTrabalho/memoria';

export interface DocumentoLido {
  readonly id: string;
  readonly dados: Dados;
}

export interface OrdemDaLeitura {
  readonly campo: string;
  readonly direcao: 'asc' | 'desc';
}

/** O erro chega traduzido, com o original em `causa`. */
export type AoFalhar = (erro: ErroApp) => void;

export interface Leitor {
  ouvirColecao(
    chave: string,
    ordem: OrdemDaLeitura | null,
    aoMudar: (documentos: readonly DocumentoLido[]) => void,
    aoFalhar: AoFalhar,
  ): () => void;
  ouvirDocumento(alvo: Alvo, aoMudar: (dados: Dados | null) => void, aoFalhar: AoFalhar): () => void;
  /** O documento como está no cache do aparelho, sem ir à rede; fora do cache, `null`. */
  lerDoCache(alvo: Alvo): Promise<Dados | null>;
  /** Lê do servidor (com fallback do cache se estiver offline); fora do banco, `null`. */
  lerDocumento(alvo: Alvo): Promise<Dados | null>;
  /**
   * Os documentos da coleção que estão no cache do aparelho, sem ir à rede (F6-T02.e: as promoções ativas no registro
   * da venda offline). Sem cache, lista vazia.
   */
  lerColecaoDoCache(chave: string): Promise<readonly DocumentoLido[]>;
}

export type EstadoDaLeitura<T> =
  | { readonly situacao: 'carregando' }
  | { readonly situacao: 'pronto'; readonly valor: T }
  | { readonly situacao: 'erro'; readonly erro: ErroApp };

/** Liga um listener aos estados: começa em carregando, vai a pronto a cada mudança e a erro se falhar. */
export function ouvirComEstado<T>(
  ouvir: (aoMudar: (valor: T) => void, aoFalhar: AoFalhar) => () => void,
  aoMudar: (estado: EstadoDaLeitura<T>) => void,
): () => void {
  aoMudar({ situacao: 'carregando' });
  return ouvir(
    (valor) => aoMudar({ situacao: 'pronto', valor }),
    (erro) => aoMudar({ situacao: 'erro', erro }),
  );
}

export function criarLeitorFirestore(db: Firestore, caminhos: CaminhosDeLeitura): Leitor {
  const referencia = (alvo: Alvo) => doc(db, caminhos.documento(alvo.colecao, alvo.id));
  return {
    ouvirColecao(chave, ordem, aoMudar, aoFalhar) {
      const ref = collection(db, caminhos.colecao(chave));
      return onSnapshot(
        ordem ? query(ref, orderBy(ordem.campo, ordem.direcao)) : ref,
        (snap) => aoMudar(snap.docs.map((d) => ({ id: d.id, dados: d.data() }))),
        (causa) => aoFalhar(erroDoFirebase(causa)),
      );
    },
    ouvirDocumento(alvo, aoMudar, aoFalhar) {
      return onSnapshot(
        referencia(alvo),
        (snap) => aoMudar(snap.exists() ? snap.data() : null),
        (causa) => aoFalhar(erroDoFirebase(causa)),
      );
    },
    async lerDoCache(alvo) {
      try {
        const snap = await getDocFromCache(referencia(alvo));
        return snap.exists() ? snap.data() : null;
      } catch {
        return null;
      }
    },
    async lerDocumento(alvo) {
      try {
        const snap = await getDoc(referencia(alvo));
        return snap.exists() ? snap.data() : null;
      } catch (causa) {
        const traduzido = erroDoFirebase(causa);
        if (traduzido.codigo === 'rede.indisponivel') {
          try {
            const cache = await getDocFromCache(referencia(alvo));
            return cache.exists() ? cache.data() : null;
          } catch {
            return null;
          }
        }
        throw traduzido;
      }
    },
    async lerColecaoDoCache(chave) {
      try {
        const snap = await getDocsFromCache(collection(db, caminhos.colecao(chave)));
        return snap.docs.map((d) => ({ id: d.id, dados: d.data() }));
      } catch {
        return [];
      }
    },
  };
}

function comparar(a: unknown, b: unknown): number {
  const valor = (v: unknown) => (v instanceof Date ? v.getTime() : v);
  const [x, y] = [valor(a), valor(b)];
  if (x === y) return 0;
  if (x === undefined || x === null) return -1;
  if (y === undefined || y === null) return 1;
  return (x as number) < (y as number) ? -1 : 1;
}

/** Leitor dos testes: entrega de novo a cada gravação no banco em memória; o cache é o próprio banco. */
export function criarLeitorEmMemoria(banco: BancoEmMemoria, caminhos: CaminhosDeLeitura): Leitor {
  const ouvir = (entregar: () => void) => {
    queueMicrotask(entregar);
    return banco.observar(entregar);
  };
  const daColecao = (chave: string): DocumentoLido[] => {
    const prefixo = `${caminhos.colecao(chave)}/`;
    return banco
      .caminhos()
      .filter((c) => c.startsWith(prefixo) && !c.slice(prefixo.length).includes('/'))
      .map((c) => ({ id: c.slice(prefixo.length), dados: banco.ler(c) as Dados }));
  };
  return {
    ouvirColecao(chave, ordem, aoMudar) {
      return ouvir(() => {
        const documentos = daColecao(chave);
        if (ordem) {
          const sinal = ordem.direcao === 'asc' ? 1 : -1;
          documentos.sort((a, b) => sinal * comparar(a.dados[ordem.campo], b.dados[ordem.campo]));
        }
        aoMudar(documentos);
      });
    },
    ouvirDocumento(alvo, aoMudar) {
      const caminho = caminhos.documento(alvo.colecao, alvo.id);
      return ouvir(() => aoMudar(banco.ler(caminho)));
    },
    lerDoCache: async (alvo) => Promise.resolve(banco.ler(caminhos.documento(alvo.colecao, alvo.id))),
    lerDocumento: async (alvo) => Promise.resolve(banco.ler(caminhos.documento(alvo.colecao, alvo.id))),
    lerColecaoDoCache: async (chave) => Promise.resolve(daColecao(chave)),
  };
}
