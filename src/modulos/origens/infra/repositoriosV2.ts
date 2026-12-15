// Repositório v2 das origens (F6-T02.d; D-34, D-84): `Lojas/{l}/Origens`, entidade editável. Entrega às telas o mesmo
// formato do v1 (`origemParaTelaV1`) e grava pela base de tela v2 (metadados, versão e auditoria `Origem-{id}-{n}`).
import { nomeDeBusca } from '@plataforma/dominio/texto';
import type { AoFalhar } from '@plataforma/infra/leitura';
import { criarRepositorioDeTelaV2, type ContextoDoRepositorioV2 } from '@plataforma/infra/repositorioDeTelaV2';
import type { AoMudarTelaV1 } from '@plataforma/infra/telaV1';
import { compararNomeV1, listaComExcluidosV1 } from '@plataforma/infra/v1';
import { ORIGENS } from '../colecoes';
import { origemParaTelaV1 } from './mapperV1';
import type { RepositoriosDeOrigens } from './repositorios';

export function criarRepositoriosDeOrigensV2(ctx: ContextoDoRepositorioV2): RepositoriosDeOrigensDaTela {
  const base = criarRepositorioDeTelaV2(ORIGENS, ctx, { entidade: 'Origem', versionada: false, daLoja: true });
  return {
    origens: {
      ouvirParaTelaV1: (aoMudar: AoMudarTelaV1, aoFalhar: AoFalhar) =>
        base.ouvirDocumentos(
          (docs) => aoMudar(listaComExcluidosV1(docs.map((d) => origemParaTelaV1(d.id, d.dados)).sort(compararNomeV1))),
          aoFalhar,
        ),
      criar: (nome: string, depositoId: string | null = null) =>
        base.criar(
          { nome, nomeBusca: nomeDeBusca(nome), depositoId: depositoId || null },
          { acao: 'criar', resumo: `Origem "${nome}" criada` },
        ),
      atualizar(id: string, nome: string, depositoId?: string | null) {
        const campos: Record<string, unknown> = { nome, nomeBusca: nomeDeBusca(nome) };
        if (depositoId !== undefined) campos['depositoId'] = depositoId || null;
        return base.atualizar(id, campos, { acao: 'editar' });
      },
      definirDeposito: (id: string, depositoId: string | null) =>
        base.atualizar(id, { depositoId: depositoId || null }, { acao: 'editar' }),
      excluir: (id: string) => base.excluir(id, { acao: 'excluir' }),
    },
  };
}

/** O que as telas usam das origens: o mesmo no v1 e no v2. */
export type RepositoriosDeOrigensDaTela = {
  readonly origens: Omit<RepositoriosDeOrigens['origens'], 'base'>;
};
