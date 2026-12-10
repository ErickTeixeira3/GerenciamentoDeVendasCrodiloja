// Contexto de repositório em memória para os testes dos repositórios dos módulos (F3-T03): banco, relógio manual,
// ids sequenciais e uma conta fixa, no layout de hoje (raiz). Só os testes o usam.
import type { DeclaracaoDeColecao } from '../registros/colecoes';
import { criarRegistroDeColecoes } from '../registros/colecoes';
import { criarCaminhos } from '../tenancy/caminhos';
import { criarGeradorSequencial, criarRelogioManual } from './adaptadores';
import { CONTEXTO_DA_RAIZ, LAYOUT_DE_HOJE } from './fonteDeDados';
import { criarLeitorEmMemoria } from './leitura';
import type { ContextoDoRepositorio } from './repositorioBaseV1';
import { criarBancoEmMemoria, criarUnidadeDeTrabalhoEmMemoria } from './unidadeDeTrabalho/memoria';
import { autorV1 } from './v1';

export const AGORA_DOS_TESTES = new Date('2026-12-10T12:00:00Z');
export const CONTA_DOS_TESTES = Object.freeze({ uid: 'u1', email: 'u1@teste.local' });
export const APP_VERSAO_DOS_TESTES = '0.0.0+teste';

export function criarContextoEmMemoria(declaracoes: readonly DeclaracaoDeColecao[]) {
  const relogio = criarRelogioManual(AGORA_DOS_TESTES);
  const banco = criarBancoEmMemoria(relogio);
  const caminhos = criarCaminhos(LAYOUT_DE_HOJE, CONTEXTO_DA_RAIZ, criarRegistroDeColecoes(declaracoes));
  const ctx: ContextoDoRepositorio = {
    leitor: criarLeitorEmMemoria(banco, caminhos),
    unidadeDeTrabalho: criarUnidadeDeTrabalhoEmMemoria(banco, caminhos),
    geradorDeId: criarGeradorSequencial(),
    relogio,
    autor: () => autorV1(CONTA_DOS_TESTES),
    appVersao: APP_VERSAO_DOS_TESTES,
  };
  return { banco, caminhos, relogio, ctx };
}

/** Espera os avisos pendentes dos listeners em memória (entregues em microtarefas). */
export const aguardarAvisos = () => new Promise<void>((resolver) => setTimeout(resolver, 0));
