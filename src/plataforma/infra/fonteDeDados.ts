// Fonte de dados da sessão (F3-T09, F6-T02.f; D-25, D-56, D-72). Junta o construtor de caminhos e a Unidade de
// Trabalho de uma empresa e loja, para a raiz de composição não precisar conhecer `plataforma/tenancy` (só a infra o
// importa). Desde a F6-T02.f, o layout padrão do app é `empresas` (`Empresas/{empresaId}/…`).
import { doc, getDoc, serverTimestamp, setDoc, updateDoc, type Firestore } from 'firebase/firestore';

import type { DeclaracaoDeColecao } from '../registros/colecoes';
import type { Registro } from '../registros/registro';
import type { UnidadeDeTrabalho } from '../aplicacao/unidadeDeTrabalho';
import {
  criarCaminhos,
  criarCaminhosGlobais,
  type Caminhos,
  type ContextoDeTenancy,
  type LayoutDeCaminhos,
} from '../tenancy/caminhos';
import { criarLeitorEmMemoria, criarLeitorFirestore, type Leitor } from './leitura';
import { criarLeituraDasParticipacoesFirestore } from './participacoes/firestore';
import { criarLeituraDasParticipacoesEmMemoria } from './participacoes/memoria';
import type { ChavesDasParticipacoes, LeituraDasParticipacoesV2 } from './participacoes/v2';
import { SCHEMA_VERSAO_GRAVADA } from './repositorioBaseV2';
import { criarUnidadeDeTrabalhoFirestore } from './unidadeDeTrabalho/firestore';
import { criarUnidadeDeTrabalhoEmMemoria, type BancoEmMemoria } from './unidadeDeTrabalho/memoria';

/** O contexto padrão da Crodiloja (F6: `Empresas/crodiloja/Lojas/principal`). */
export const CONTEXTO_CRODILOJA: ContextoDeTenancy = Object.freeze({ empresaId: 'crodiloja', lojaId: 'principal' });
/** @deprecated Alias mantido para compatibilidade temporária de testes. */
export const CONTEXTO_DA_RAIZ = CONTEXTO_CRODILOJA;

export const LAYOUT_EMPRESAS: LayoutDeCaminhos = Object.freeze({ tipo: 'empresas' });

export interface DadosDaSessao {
  readonly caminhos: Caminhos;
  readonly unidadeDeTrabalho: UnidadeDeTrabalho;
  readonly leitor: Leitor;
}

export interface FonteDeDados {
  abrirSessao(contexto: ContextoDeTenancy): DadosDaSessao;
  /** Leitor só das coleções globais e do grupo `Membros` (F4-T06.a, F6-T02.f). */
  leitorGlobal(): Leitor;
  /** Unidade de Trabalho só para coleções globais (F8: `Usuarios`, `ErrosApp`, `Planos`). */
  unidadeGlobal(): UnidadeDeTrabalho;
  /** Participações v2 (F6-T02.b2): membros pelo `collectionGroup` e leitura de `Empresas`. */
  leitorDeParticipacoes(chaves: ChavesDasParticipacoes): LeituraDasParticipacoesV2;
  /** Grava `Usuarios/{uid}.ultimoContexto` silenciosamente (sem bloquear offline). */
  salvarUltimoContexto(chaveUsuarios: string, uid: string, contexto: ContextoDeTenancy): Promise<void>;
}

export function criarFonteFirestore(
  db: Firestore,
  colecoes: Registro<DeclaracaoDeColecao>,
  layout: LayoutDeCaminhos = LAYOUT_EMPRESAS,
): FonteDeDados {
  const globais = criarCaminhosGlobais(colecoes);
  return {
    abrirSessao(contexto) {
      const caminhos = criarCaminhos(layout, contexto, colecoes);
      return {
        caminhos,
        unidadeDeTrabalho: criarUnidadeDeTrabalhoFirestore(db, caminhos),
        leitor: criarLeitorFirestore(db, caminhos),
      };
    },
    leitorGlobal: () => criarLeitorFirestore(db, globais),
    unidadeGlobal: () => criarUnidadeDeTrabalhoFirestore(db, globais),
    leitorDeParticipacoes: (chaves) => criarLeituraDasParticipacoesFirestore(db, globais, chaves),
    async salvarUltimoContexto(chaveUsuarios, uid, contexto) {
      try {
        const ref = doc(db, globais.documento(chaveUsuarios, uid));
        const snap = await getDoc(ref);
        const ultimoContexto = { empresaId: contexto.empresaId, lojaId: contexto.lojaId };
        if (snap.exists()) {
          const versao = (Number(snap.data()['versao']) || 1) + 1;
          await updateDoc(ref, { ultimoContexto, atualizadoEm: serverTimestamp(), atualizadoPorUid: uid, versao });
        } else {
          await setDoc(ref, {
            nome: '',
            ultimoContexto,
            preferencias: {},
            aceites: [],
            criadoEm: serverTimestamp(),
            criadoPorUid: uid,
            atualizadoEm: serverTimestamp(),
            atualizadoPorUid: uid,
            versao: 1,
            schemaVersao: SCHEMA_VERSAO_GRAVADA,
            excluido: false,
            excluidoEm: null,
            excluidoPorUid: null,
          });
        }
      } catch {
        // Sem conexão ou em ambiente somente leitura, não bloqueia a entrada na loja.
      }
    },
  };
}

export function criarFonteEmMemoria(
  banco: BancoEmMemoria,
  colecoes: Registro<DeclaracaoDeColecao>,
  layout: LayoutDeCaminhos = LAYOUT_EMPRESAS,
): FonteDeDados {
  const globais = criarCaminhosGlobais(colecoes);
  return {
    abrirSessao(contexto) {
      const caminhos = criarCaminhos(layout, contexto, colecoes);
      return {
        caminhos,
        unidadeDeTrabalho: criarUnidadeDeTrabalhoEmMemoria(banco, caminhos),
        leitor: criarLeitorEmMemoria(banco, caminhos),
      };
    },
    leitorGlobal: () => criarLeitorEmMemoria(banco, globais),
    unidadeGlobal: () => criarUnidadeDeTrabalhoEmMemoria(banco, globais),
    leitorDeParticipacoes: (chaves) => criarLeituraDasParticipacoesEmMemoria(banco, globais, chaves),
    async salvarUltimoContexto(chaveUsuarios, uid, contexto) {
      const caminho = globais.documento(chaveUsuarios, uid);
      const atual = banco.ler(caminho);
      const agora = new Date();
      const ultimoContexto = { empresaId: contexto.empresaId, lojaId: contexto.lojaId };
      if (atual) {
        banco.semear(caminho, {
          ...atual,
          ultimoContexto,
          atualizadoEm: agora,
          atualizadoPorUid: uid,
          versao: (Number(atual['versao']) || 1) + 1,
        });
      } else {
        banco.semear(caminho, {
          nome: '',
          ultimoContexto,
          preferencias: {},
          aceites: [],
          criadoEm: agora,
          criadoPorUid: uid,
          atualizadoEm: agora,
          atualizadoPorUid: uid,
          versao: 1,
          schemaVersao: SCHEMA_VERSAO_GRAVADA,
          excluido: false,
          excluidoEm: null,
          excluidoPorUid: null,
        });
      }
      return Promise.resolve();
    },
  };
}
