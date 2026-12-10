// Participações em memória (F4-T01.a), para os testes: um mapa fixo de uid para as participações da conta.
import type { FonteDeParticipacoes, ParticipacoesDaConta } from '../../aplicacao/participacoes';
import { sucesso } from '../../dominio/erros';

const NENHUMA: ParticipacoesDaConta = { admin: false, participacoes: [] };

export function criarParticipacoesEmMemoria(
  porConta: Readonly<Record<string, ParticipacoesDaConta>> = {},
): FonteDeParticipacoes {
  return { daConta: (uid) => Promise.resolve(sucesso(porConta[uid] ?? NENHUMA)) };
}
