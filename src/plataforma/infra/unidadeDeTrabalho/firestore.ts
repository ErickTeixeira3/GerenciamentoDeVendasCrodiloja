// Adaptador Firestore da Unidade de Trabalho (F3-T09; D-43, D-72). Lote: um `writeBatch`, sem leituras; o `commit`
// entra na fila local na hora (cache persistente, F3-T01) e a promessa dele é a confirmação do servidor. Transação:
// `runTransaction`, com as escritas aplicadas só no fim, se o caso de uso devolver sucesso.
import {
  arrayUnion,
  doc,
  increment,
  runTransaction,
  serverTimestamp,
  writeBatch,
  type DocumentReference,
  type Firestore,
  type Transaction,
  type WriteBatch,
} from 'firebase/firestore';

import { ehErroApp, falha, sucesso, type ErroApp, type Result } from '../../dominio/erros';
import {
  acumularEscritas,
  conferirTamanhoDoLote,
  conferirVersao,
  ehObjetoSimples,
  ValorEspecial,
  type Alvo,
  type Dados,
  type Operacao,
  type Transacao,
  type UnidadeDeTrabalho,
} from '../../aplicacao/unidadeDeTrabalho';
import type { CaminhosDeLeitura } from '../../tenancy/caminhos';
import { erroDoFirebase } from '../firebase/erros';
import { medirEscrita, medirLeitura } from '../firebase/medidorDeCusto';

/** Troca os valores especiais pelos do SDK, em qualquer profundidade. */
export function paraFirestore(valor: unknown, referencia: (alvo: Alvo) => DocumentReference): unknown {
  const converter = (v: unknown) => paraFirestore(v, referencia);
  if (valor instanceof ValorEspecial) {
    if (valor.tipo === 'horaDoServidor') return serverTimestamp();
    if (valor.tipo === 'incremento') return increment(valor.numero);
    if (valor.tipo === 'referencia') return referencia(valor.alvo as Alvo);
    return arrayUnion(...valor.itens.map(converter));
  }
  if (Array.isArray(valor)) return valor.map(converter);
  if (ehObjetoSimples(valor)) return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, converter(v)]));
  return valor;
}

const traduzir = (causa: unknown): ErroApp => (ehErroApp(causa) ? causa : erroDoFirebase(causa));

export function criarUnidadeDeTrabalhoFirestore(db: Firestore, caminhos: CaminhosDeLeitura): UnidadeDeTrabalho {
  const referencia = (alvo: Alvo): DocumentReference =>
    doc(
      db,
      alvo.versao === undefined
        ? caminhos.documento(alvo.colecao, alvo.id)
        : caminhos.versao(alvo.colecao, alvo.id, alvo.versao),
    );

  // `WriteBatch` e `Transaction` têm os mesmos métodos, mas o TypeScript não junta as sobrecargas da união.
  const aplicar = (destino: WriteBatch | Transaction, op: Operacao) => {
    const ref = referencia(op.alvo);
    const dados = paraFirestore(op.dados, referencia) as Record<string, unknown>;
    const alvo = destino as WriteBatch;
    medirEscrita(op.alvo.colecao);
    if (op.tipo === 'criar') alvo.set(ref, dados);
    else if (op.tipo === 'mesclar') alvo.set(ref, dados, { merge: true });
    else alvo.update(ref, dados);
  };

  return {
    lote() {
      const { escritas, operacoes, fechar } = acumularEscritas();
      return {
        ...escritas,
        get operacoes() {
          return operacoes.length;
        },
        enviar() {
          fechar();
          const tamanho = conferirTamanhoDoLote(operacoes.length);
          if (!tamanho.ok) return tamanho;
          if (operacoes.length === 0) return sucesso({ noServidor: Promise.resolve(sucesso(undefined)) });
          let lote: WriteBatch;
          try {
            lote = writeBatch(db);
            for (const op of operacoes) aplicar(lote, op);
          } catch (causa) {
            return falha(traduzir(causa));
          }
          const noServidor = lote.commit().then(
            (): Result<void> => sucesso(undefined),
            (causa: unknown): Result<void> => falha(traduzir(causa)),
          );
          return sucesso({ noServidor });
        },
      };
    },

    async emTransacao<T>(executar: (t: Transacao) => Promise<Result<T>>): Promise<Result<T>> {
      try {
        return await runTransaction(db, async (tx) => {
          const { escritas, operacoes, fechar } = acumularEscritas();
          const ler = async (alvo: Alvo): Promise<Dados | null> => {
            const snap = await tx.get(referencia(alvo));
            medirLeitura(alvo.colecao, snap);
            return snap.exists() ? snap.data() : null;
          };
          const resultado = await executar({
            ...escritas,
            ler,
            exigirVersao: async (alvo, versao) => conferirVersao(await ler(alvo), alvo, versao),
          });
          fechar();
          if (resultado.ok) for (const op of operacoes) aplicar(tx, op);
          return resultado;
        });
      } catch (causa) {
        return falha(traduzir(causa));
      }
    },
  };
}
