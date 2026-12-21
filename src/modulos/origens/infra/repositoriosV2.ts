// Repositório v2 das origens (F6-T02.d; D-34, D-84): `Lojas/{l}/Origens`, entidade editável. Grava pela base de
// tela v2 (metadados, versão e auditoria `Origem-{id}-{n}`). Na exclusão de um depósito, as origens ligadas a ele são
// desligadas no último lote da exclusão (`paraOEstoque`, F11-T07.a, D-95). O `app/` o registra como participante da
// exclusão do estoque (D-73); a infra não importa outro módulo, e a forma é conferida no registro.
import type { Escritas } from '@plataforma/aplicacao/unidadeDeTrabalho';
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
  /** As origens ativas ligadas ao depósito, lidas do cache, são desligadas no último lote da exclusão dele. */
  const paraOEstoque = {
    async preparar(depositoId: string): Promise<(escritas: Escritas) => void> {
      const ligadas = (await ctx.leitor.lerColecaoDoCache(ORIGENS)).filter(
        (d) => d.dados['depositoId'] === depositoId && d.dados['excluido'] !== true,
      );
      return (escritas) => {
        for (const d of ligadas)
          base.entidades.editar(escritas, d.id, d.dados, { depositoId: null }, { acao: 'editar' });
      };
    },
  };
  return {
    paraOEstoque,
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
export type RepositoriosDeOrigensDaTela = Pick<ReturnType<typeof criarRepositoriosDeOrigensV2>, 'origens'>;
