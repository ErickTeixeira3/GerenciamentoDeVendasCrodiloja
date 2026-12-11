// Fonte de dados da sessão (F3-T09; D-25, D-56, D-72). Junta o construtor de caminhos e a Unidade de Trabalho de
// uma empresa e loja, para a raiz de composição não precisar conhecer `plataforma/tenancy` (só a infra o importa).
// Até a F6, o layout é o `raiz` (os dados de hoje), só com o contexto da Crodiloja. A F6-T02 troca para `empresas`.
import type { Firestore } from 'firebase/firestore';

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
import { criarUnidadeDeTrabalhoFirestore } from './unidadeDeTrabalho/firestore';
import { criarUnidadeDeTrabalhoEmMemoria, type BancoEmMemoria } from './unidadeDeTrabalho/memoria';

/** O contexto que os dados de hoje (na raiz do banco) atendem. */
export const CONTEXTO_DA_RAIZ: ContextoDeTenancy = Object.freeze({ empresaId: 'crodiloja', lojaId: 'principal' });

export const LAYOUT_DE_HOJE: LayoutDeCaminhos = Object.freeze({ tipo: 'raiz', contextoDaRaiz: CONTEXTO_DA_RAIZ });

export interface DadosDaSessao {
  readonly caminhos: Caminhos;
  readonly unidadeDeTrabalho: UnidadeDeTrabalho;
  readonly leitor: Leitor;
}

export interface FonteDeDados {
  abrirSessao(contexto: ContextoDeTenancy): DadosDaSessao;
  /** Leitor só das coleções globais, sem empresa nem loja (F4-T06.a): o que o app lê antes de escolher a loja. */
  leitorGlobal(): Leitor;
}

export function criarFonteFirestore(
  db: Firestore,
  colecoes: Registro<DeclaracaoDeColecao>,
  layout: LayoutDeCaminhos = LAYOUT_DE_HOJE,
): FonteDeDados {
  return {
    abrirSessao(contexto) {
      const caminhos = criarCaminhos(layout, contexto, colecoes);
      return {
        caminhos,
        unidadeDeTrabalho: criarUnidadeDeTrabalhoFirestore(db, caminhos),
        leitor: criarLeitorFirestore(db, caminhos),
      };
    },
    leitorGlobal: () => criarLeitorFirestore(db, criarCaminhosGlobais(colecoes)),
  };
}

export function criarFonteEmMemoria(
  banco: BancoEmMemoria,
  colecoes: Registro<DeclaracaoDeColecao>,
  layout: LayoutDeCaminhos = LAYOUT_DE_HOJE,
): FonteDeDados {
  return {
    abrirSessao(contexto) {
      const caminhos = criarCaminhos(layout, contexto, colecoes);
      return {
        caminhos,
        unidadeDeTrabalho: criarUnidadeDeTrabalhoEmMemoria(banco, caminhos),
        leitor: criarLeitorEmMemoria(banco, caminhos),
      };
    },
    leitorGlobal: () => criarLeitorEmMemoria(banco, criarCaminhosGlobais(colecoes)),
  };
}
