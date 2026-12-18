// Repositório v2 das origens (F6-T02.d; D-34, D-84): `Lojas/{l}/Origens`, entidade editável. Grava pela base de
// tela v2 (metadados, versão e auditoria `Origem-{id}-{n}`).
import { nomeDeBusca } from '@plataforma/dominio/texto';
import type { AoFalhar } from '@plataforma/infra/leitura';
import { compararPorNome, listaComExcluidos, type RegistroDeTela } from '@plataforma/infra/listasDeTela';
import { criarRepositorioDeTelaV2, type ContextoDoRepositorioV2 } from '@plataforma/infra/repositorioDeTelaV2';
import type { AoMudarTelaV1, ObjetoDaTelaV1 } from '@plataforma/infra/telaV1';
import { ORIGENS } from '../colecoes';

const origemParaTela = (id: string, dados: RegistroDeTela): ObjetoDaTelaV1 => ({
  id,
  ...dados,
  nome: (typeof dados['nome'] === 'string' && dados['nome']) || 'Origem sem nome',
  depositoId: typeof dados['depositoId'] === 'string' && dados['depositoId'] ? dados['depositoId'] : null,
});

export function criarRepositoriosDeOrigensV2(ctx: ContextoDoRepositorioV2) {
  const base = criarRepositorioDeTelaV2(ORIGENS, ctx, { entidade: 'Origem', versionada: false, daLoja: true });
  return {
    origens: {
      ouvirParaTelaV1: (aoMudar: AoMudarTelaV1, aoFalhar: AoFalhar) =>
        base.ouvirDocumentos(
          (docs) => aoMudar(listaComExcluidos(docs.map((d) => origemParaTela(d.id, d.dados)).sort(compararPorNome))),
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
      /** Lê o depósito atual da origem (do cache ou servidor, F7-T04, D-15). */
      async lerDeposito(id: string): Promise<string | null> {
        const dados =
          (await ctx.leitor.lerDoCache({ colecao: ORIGENS, id })) ??
          (await ctx.leitor.lerDocumento({ colecao: ORIGENS, id }));
        const dep = dados?.['depositoId'];
        return typeof dep === 'string' && dep ? dep : null;
      },
    },
  };
}

/** O que as telas usam das origens. */
export type RepositoriosDeOrigensDaTela = ReturnType<typeof criarRepositoriosDeOrigensV2>;
