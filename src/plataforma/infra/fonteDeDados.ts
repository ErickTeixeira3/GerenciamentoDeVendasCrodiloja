// Fonte de dados da sessão (F3-T09, F6-T02.f; D-25, D-56, D-72). Junta o construtor de caminhos e a Unidade de
// Trabalho de uma empresa e loja, para a raiz de composição não precisar conhecer `plataforma/tenancy` (só a infra o
// importa). Desde a F6-T02.f, o layout padrão do app é `empresas` (`Empresas/{empresaId}/…`). Desde a F12-T06 (AF-12),
// `Usuarios/{uid}` sai daqui: só o repositório do usuário o grava.
import type { Firestore } from 'firebase/firestore';

import type { DeclaracaoDeColecao } from '../registros/colecoes';
import type { Registro } from '../registros/registro';
import type { UnidadeDeTrabalho } from '../aplicacao/unidadeDeTrabalho';
import {
  criarCaminhos,
  criarCaminhosDaEmpresa,
  criarCaminhosGlobais,
  type Caminhos,
  type ContextoDeTenancy,
  type LayoutDeCaminhos,
} from '../tenancy/caminhos';
import { criarLeitorFirestore, type Leitor } from './leitura';
import { criarLeitorEmMemoria } from './leituraEmMemoria';
import { criarLeituraDasParticipacoesFirestore } from './participacoes/firestore';
import { criarLeituraDasParticipacoesEmMemoria } from './participacoes/memoria';
import type { ChavesDasParticipacoes, LeituraDasParticipacoesV2 } from './participacoes/v2';
import { criarUnidadeDeTrabalhoFirestore } from './unidadeDeTrabalho/firestore';
import { criarUnidadeDeTrabalhoEmMemoria, type BancoEmMemoria } from './unidadeDeTrabalho/memoria';

/** O contexto padrão da Crodiloja (F6: `Empresas/crodiloja/Lojas/principal`). */
export const CONTEXTO_CRODILOJA: ContextoDeTenancy = Object.freeze({ empresaId: 'crodiloja', lojaId: 'principal' });

export const LAYOUT_EMPRESAS: LayoutDeCaminhos = Object.freeze({ tipo: 'empresas' });

export interface DadosDaSessao {
  readonly caminhos: Caminhos;
  readonly unidadeDeTrabalho: UnidadeDeTrabalho;
  readonly leitor: Leitor;
}

/** A sessão da empresa, sem loja (F14-T02, AF-48): uma coleção de loja é recusada. */
export type DadosDaEmpresa = Omit<DadosDaSessao, 'caminhos'>;

export interface FonteDeDados {
  abrirSessao(contexto: ContextoDeTenancy): DadosDaSessao;
  /** Só a empresa, para as operações que não são de uma loja (o admin, o aceite do convite). */
  abrirEmpresa(empresaId: string): DadosDaEmpresa;
  /** Leitor só das coleções globais e do grupo `Membros` (F4-T06.a, F6-T02.f). */
  leitorGlobal(): Leitor;
  /** Unidade de Trabalho só para coleções globais (F8: `Usuarios`, `ErrosApp`, `Planos`). */
  unidadeGlobal(): UnidadeDeTrabalho;
  /** Participações v2 (F6-T02.b2): membros pelo `collectionGroup` e leitura de `Empresas`. */
  leitorDeParticipacoes(chaves: ChavesDasParticipacoes): LeituraDasParticipacoesV2;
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
    abrirEmpresa(empresaId) {
      const caminhos = criarCaminhosDaEmpresa(layout, empresaId, colecoes);
      return {
        unidadeDeTrabalho: criarUnidadeDeTrabalhoFirestore(db, caminhos),
        leitor: criarLeitorFirestore(db, caminhos),
      };
    },
    leitorGlobal: () => criarLeitorFirestore(db, globais),
    unidadeGlobal: () => criarUnidadeDeTrabalhoFirestore(db, globais),
    leitorDeParticipacoes: (chaves) => criarLeituraDasParticipacoesFirestore(db, globais, chaves),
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
    abrirEmpresa(empresaId) {
      const caminhos = criarCaminhosDaEmpresa(layout, empresaId, colecoes);
      return {
        unidadeDeTrabalho: criarUnidadeDeTrabalhoEmMemoria(banco, caminhos),
        leitor: criarLeitorEmMemoria(banco, caminhos),
      };
    },
    leitorGlobal: () => criarLeitorEmMemoria(banco, globais),
    unidadeGlobal: () => criarUnidadeDeTrabalhoEmMemoria(banco, globais),
    leitorDeParticipacoes: (chaves) => criarLeituraDasParticipacoesEmMemoria(banco, globais, chaves),
  };
}
