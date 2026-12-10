// Depósito padrão atômico (F3-T04; TAXDEP-07). "Tornar Padrão" grava `padrao` em todos os depósitos da lista num lote
// só, com a mesma entrada de histórico de hoje em cada um. Antes, eram N gravações soltas: uma falha no meio deixava
// dois padrões, ou nenhum. Espera a confirmação do servidor, como hoje.
import type { DocumentosV1 } from '@plataforma/aplicacao/documentosV1';
import type { UnidadeDeTrabalho } from '@plataforma/aplicacao/unidadeDeTrabalho';
import type { Result } from '@plataforma/dominio/erros';

export interface DependenciasDoDepositoPadrao {
  readonly unidadeDeTrabalho: UnidadeDeTrabalho;
  readonly depositos: DocumentosV1;
}

/** `padrao: true` no depósito escolhido e `false` nos outros da lista que a tela mostra. */
export async function definirDepositoPadraoV1(
  deps: DependenciasDoDepositoPadrao,
  depositoId: string,
  ids: readonly string[],
): Promise<Result<void>> {
  const lote = deps.unidadeDeTrabalho.lote();
  for (const id of new Set(ids)) {
    const padrao = id === depositoId;
    lote.atualizarParcial(
      deps.depositos.alvo(id),
      deps.depositos.camposDeEdicao(
        { padrao },
        { acao: 'EDICAO', detalhes: 'Depósito atualizado', alteracoes: { padrao } },
      ),
    );
  }
  const envio = lote.enviar();
  return envio.ok ? envio.valor.noServidor : envio;
}
