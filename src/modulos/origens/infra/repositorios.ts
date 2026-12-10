// Repositório de origens (coleção `Eventos` de hoje) no formato de hoje (F3-T03).
import type { AoFalhar } from '@plataforma/infra/leitura';
import { criarRepositorioBaseV1, type ContextoDoRepositorio } from '@plataforma/infra/repositorioBaseV1';
import type { AoMudarTelaV1 } from '@plataforma/infra/telaV1';
import { compararNomeV1, listaComExcluidosV1 } from '@plataforma/infra/v1';
import { ORIGENS } from '../colecoes';
import { origemParaTelaV1 } from './mapperV1';

export function criarRepositoriosDeOrigens(ctx: ContextoDoRepositorio) {
  const base = criarRepositorioBaseV1(ORIGENS, ctx);
  const origens = {
    base,
    ouvirParaTelaV1: (aoMudar: AoMudarTelaV1, aoFalhar: AoFalhar) =>
      base.ouvirDocumentos(
        (docs) => aoMudar(listaComExcluidosV1(docs.map((d) => origemParaTelaV1(d.id, d.dados)).sort(compararNomeV1))),
        aoFalhar,
      ),
    criar: (nome: string, depositoId: string | null = null) =>
      base.criar(
        { nome, depositoId: depositoId || null },
        { acao: 'CRIACAO', detalhes: `Origem "${nome}" criada`, alteracoes: { nome, depositoId: depositoId || null } },
      ),
    atualizar(id: string, nome: string, depositoId?: string | null) {
      const campos: Record<string, unknown> = { nome };
      if (depositoId !== undefined) campos['depositoId'] = depositoId || null;
      return base.atualizar(id, campos, {
        acao: 'EDICAO',
        detalhes: `Origem atualizada para "${nome}"`,
        alteracoes: { ...campos },
      });
    },
    definirDeposito: (id: string, depositoId: string | null) =>
      base.atualizar(
        id,
        { depositoId: depositoId || null },
        {
          acao: 'EDICAO_DEPOSITO',
          detalhes: 'Depósito vinculado alterado',
          alteracoes: { depositoId: depositoId || null },
        },
      ),
    excluir: (id: string) => base.excluir(id, { acao: 'EXCLUSAO', detalhes: 'Origem excluída em tela (soft delete)' }),
  };
  return { origens };
}

export type RepositoriosDeOrigens = ReturnType<typeof criarRepositoriosDeOrigens>;
