// O contrato das portas da plataforma no adaptador em memória (F15-T01; AF-35, DoD-15). Os mesmos casos rodam no
// Firestore do emulador em `tests/integracao/contrato.test.ts`.
import { criarFonteEmMemoria } from '@plataforma/infra/fonteDeDados';
import { criarBancoEmMemoria } from '@plataforma/infra/unidadeDeTrabalho/memoria';

import { COLECOES_DO_CONTRATO, type AmbienteDoContrato } from '../suporte/contrato/ambiente';
import { contratoDoLeitor } from '../suporte/contrato/leitor';
import { contratoDasParticipacoes, contratoDasPortasBase } from '../suporte/contrato/portasBase';
import { contratoDaUnidadeDeTrabalho } from '../suporte/contrato/unidadeDeTrabalho';

function criarAmbiente(): Promise<AmbienteDoContrato> {
  const banco = criarBancoEmMemoria();
  return Promise.resolve({
    fonte: criarFonteEmMemoria(banco, COLECOES_DO_CONTRATO),
    semear: async (caminho, dados) => Promise.resolve(banco.semear(caminho, dados)),
    ler: async (caminho) => Promise.resolve(banco.ler(caminho)),
    semRede: async () => Promise.resolve(banco.definirConexao(false)),
    comRede: async () => Promise.resolve(banco.definirConexao(true)),
  });
}

contratoDaUnidadeDeTrabalho(criarAmbiente);
contratoDoLeitor(criarAmbiente);
contratoDasParticipacoes(criarAmbiente);
contratoDasPortasBase(criarAmbiente);
