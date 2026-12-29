// Casos de uso das regras de preço (F14-T07.c; AF-33, D-72): as regras que estavam no repositório v2 da precificação
// (`infra/repositoriosV2.ts`), que agora só liga as portas e lê. A regra é da origem (o id é o da origem, M4): criar
// de novo depois de excluída grava o conteúdo novo sobre a excluída, como restauração (D-87); sem nome, a regra leva
// o da origem; excluir também tira de `ativo`.
import { editarDoCache, gravarNoLote, type EntidadesV2 } from '@plataforma/aplicacao/documentosV2';
import type { Dados, UnidadeDeTrabalho } from '@plataforma/aplicacao/unidadeDeTrabalho';
import type { Ajuste } from '@plataforma/dominio/dinheiro';
import { sucesso, type Result } from '@plataforma/dominio/erros';
import type { DadosDaRegra } from '../dominio/regra';

export interface DependenciasDasRegras {
  readonly unidadeDeTrabalho: UnidadeDeTrabalho;
  /** `Lojas/{l}/RegrasPreco/{origemId}`, versionada. */
  readonly regras: EntidadesV2;
}

const ajusteGravavel = (a: Ajuste | null): Dados | null =>
  a === null
    ? null
    : a.modo === 'percentual'
      ? { modo: 'percentual', bp: a.bp }
      : { modo: 'valor', centavos: a.centavos };

/** A regra do formulário → os campos gravados. Sem nome, o da origem (o formulário sempre manda um). */
export const camposDaRegra = (regra: DadosDaRegra): Dados => ({
  nome: regra.nome.trim() || `Regra - ${regra.origemId}`,
  ativo: regra.ativo,
  comissao: ajusteGravavel(regra.comissao),
  descontoPadrao: ajusteGravavel(regra.descontoPadrao),
  precosPorCategoriaCentavos: { ...regra.precosPorCategoria },
  precosPorColecaoCentavos: { ...regra.precosPorColecao },
  precosPorProdutoCentavos: { ...regra.precosPorProduto },
});

/**
 * O id é o da origem (M4): uma segunda regra da mesma origem é recusada pelo banco. Depois de excluída, a origem volta
 * a aparecer "sem regra", e criar de novo grava o conteúdo novo sobre a excluída, como restauração (D-87).
 */
export async function criarRegra(
  deps: DependenciasDasRegras,
  regra: DadosDaRegra,
): Promise<Result<{ readonly id: string }>> {
  const id = regra.origemId;
  const anterior = await deps.regras.lerDoCache(id);
  const r =
    anterior?.['excluido'] !== true
      ? await gravarNoLote(deps.unidadeDeTrabalho, (lote) => {
          deps.regras.criar(lote, camposDaRegra(regra), { acao: 'criar' }, id);
        })
      : await editarDoCache(deps.unidadeDeTrabalho, deps.regras, id, (lote, excluida) => {
          const restaurada = { ...camposDaRegra(regra), excluido: false, excluidoEm: null, excluidoPorUid: null };
          deps.regras.editar(lote, id, excluida, restaurada, { acao: 'restaurar' });
        });
  return r.ok ? sucesso({ id }) : r;
}

export const editarRegra = (deps: DependenciasDasRegras, id: string, regra: DadosDaRegra) =>
  editarDoCache(deps.unidadeDeTrabalho, deps.regras, id, (lote, anterior) => {
    deps.regras.editar(lote, id, anterior, camposDaRegra(regra), { acao: 'editar' });
  });

export const alternarAtivoDaRegra = (deps: DependenciasDasRegras, id: string, ativoAtual: boolean) =>
  editarDoCache(deps.unidadeDeTrabalho, deps.regras, id, (lote, anterior) => {
    deps.regras.editar(lote, id, anterior, { ativo: !ativoAtual }, { acao: 'editar' });
  });

/** Exclusão lógica; a regra excluída também sai de `ativo`. */
export const excluirRegra = (deps: DependenciasDasRegras, id: string) =>
  editarDoCache(deps.unidadeDeTrabalho, deps.regras, id, (lote, anterior) => {
    deps.regras.excluir(lote, id, anterior, { acao: 'excluir' }, { ativo: false });
  });
