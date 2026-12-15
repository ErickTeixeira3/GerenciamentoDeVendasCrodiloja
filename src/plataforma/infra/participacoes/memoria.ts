// Participações em memória (F4-T01.a), para os testes: um mapa fixo de uid para as participações da conta; e, desde a
// F6-T02.b, a leitura v2 sobre o banco em memória.
import type { FonteDeParticipacoes, ParticipacoesDaConta } from '../../aplicacao/participacoes';
import { sucesso } from '../../dominio/erros';
import type { CaminhosGlobais } from '../../tenancy/caminhos';
import type { BancoEmMemoria } from '../unidadeDeTrabalho/memoria';
import type { ChavesDasParticipacoes, LeituraDasParticipacoesV2 } from './v2';

const NENHUMA: ParticipacoesDaConta = { admin: false, participacoes: [] };

export function criarParticipacoesEmMemoria(
  porConta: Readonly<Record<string, ParticipacoesDaConta>> = {},
): FonteDeParticipacoes {
  return { daConta: (uid) => Promise.resolve(sucesso(porConta[uid] ?? NENHUMA)) };
}

/**
 * Leitura das participações v2 sobre o banco em memória (F6-T02.b): o grupo é todo documento cuja coleção tem o
 * nome do grupo, logo abaixo de uma empresa (`{empresas}/{empresaId}/{grupo}/{uid}`).
 */
export function criarLeituraDasParticipacoesEmMemoria(
  banco: Pick<BancoEmMemoria, 'ler' | 'caminhos'>,
  caminhos: CaminhosGlobais,
  chaves: ChavesDasParticipacoes,
): LeituraDasParticipacoesV2 {
  const empresas = caminhos.colecao(chaves.empresas);
  const grupo = caminhos.grupoDeColecoes(chaves.membros);
  const documentos = (filtro: (partes: string[]) => boolean) =>
    banco
      .caminhos()
      .map((c) => c.split('/'))
      .filter(filtro)
      .map((partes) => ({ partes, dados: banco.ler(partes.join('/')) ?? {} }));
  return {
    membrosDaConta: (uid) =>
      Promise.resolve(
        documentos((p) => p.length === 4 && p[0] === empresas && p[2] === grupo)
          .filter((d) => d.dados['uid'] === uid)
          .map((d) => ({ empresaId: d.partes[1] ?? '', dados: d.dados })),
      ),
    empresa: (empresaId) => {
      const dados = banco.ler(caminhos.documento(chaves.empresas, empresaId));
      return Promise.resolve(dados ? { id: empresaId, dados } : null);
    },
    empresas: () =>
      Promise.resolve(
        documentos((p) => p.length === 2 && p[0] === empresas).map((d) => ({ id: d.partes[1] ?? '', dados: d.dados })),
      ),
  };
}
