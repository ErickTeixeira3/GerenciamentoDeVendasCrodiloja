// Casos de uso das promoções (F14-T07.c; AF-33, D-72): as regras que estavam no repositório v2 das promoções
// (`infra/repositoriosV2.ts`), que agora só liga as portas e lê. A promoção nova vale em todas as lojas da empresa
// (`escopo.lojaIds: null`) e recebe a `ordem` de criação; a edição mantém as lojas gravadas no escopo, que a tela não
// edita (AF-32), e troca as origens (`null` = todas); o nome vazio, a quantidade mínima e o modo têm valor padrão;
// excluir também tira de `ativo`.
import { editarDoCache, gravarNoLote, type EntidadesV2 } from '@plataforma/aplicacao/documentosV2';
import type { Relogio } from '@plataforma/aplicacao/portas';
import type { Dados, UnidadeDeTrabalho } from '@plataforma/aplicacao/unidadeDeTrabalho';
import type { Ajuste } from '@plataforma/dominio/dinheiro';
import { sucesso, type Result } from '@plataforma/dominio/erros';
import type { DadosDaPromocao } from '../dominio/promocao';

export interface DependenciasDasPromocoes {
  readonly unidadeDeTrabalho: UnidadeDeTrabalho;
  readonly relogio: Relogio;
  /** `Empresas/{e}/Promocoes`, versionada. */
  readonly promocoes: EntidadesV2;
}

const ajusteGravavel = (a: Ajuste): Dados =>
  a.modo === 'percentual' ? { modo: 'percentual', bp: a.bp } : { modo: 'valor', centavos: a.centavos };

/**
 * A promoção da tela → os campos gravados, sem o `escopo` e sem os que só a criação dá (a `ordem` e o `tipo`, que é a
 * família da promoção). O `modoAplicacao` é a chave de uma estratégia do registro e volta como a tela o recebeu.
 */
export const camposDaPromocao = (p: DadosDaPromocao): Dados => ({
  nome: p.nome.trim() || 'Promoção sem nome',
  ativo: p.ativo,
  tipoAlvo: p.tipoAlvo || 'categoria',
  alvoIds: [...p.alvoIds],
  quantidadeMinima: Math.max(1, Math.trunc(p.quantidadeMinima) || 1),
  modoAplicacao: p.modoAplicacao || 'lote',
  desconto: ajusteGravavel(p.desconto),
});

const origensDoEscopo = (p: DadosDaPromocao): string[] | null => (p.origemIds ? [...p.origemIds] : null);

/** As lojas gravadas no escopo; sem elas (ou num documento antigo), todas (`null`). */
export function lojasGravadas(anterior: Dados): readonly string[] | null {
  const escopo = anterior['escopo'];
  const lojas = escopo && typeof escopo === 'object' ? (escopo as Dados)['lojaIds'] : null;
  return Array.isArray(lojas) ? (lojas as string[]) : null;
}

/**
 * A ordem de aplicação na tela continua a de hoje (ativas, depois o nome); `ordem` guarda a de criação, como a M010 faz
 * com as antigas (0, 1, 2…): uma nova recebe a hora em milissegundos, que fica depois de todas. Uma promoção nova vale
 * em todas as lojas da empresa.
 */
export async function criarPromocao(
  deps: DependenciasDasPromocoes,
  p: DadosDaPromocao,
): Promise<Result<{ readonly id: string }>> {
  let id = '';
  const r = await gravarNoLote(deps.unidadeDeTrabalho, (lote) => {
    const dados = {
      ...camposDaPromocao(p),
      tipo: 'quantidade',
      escopo: { lojaIds: null, origemIds: origensDoEscopo(p) },
      ordem: deps.relogio.agora().getTime(),
    };
    id = deps.promocoes.criar(lote, dados, { acao: 'criar' }).id;
  });
  return r.ok ? sucesso({ id }) : r;
}

export const editarPromocao = (deps: DependenciasDasPromocoes, id: string, p: DadosDaPromocao) =>
  editarDoCache(deps.unidadeDeTrabalho, deps.promocoes, id, (lote, anterior) => {
    const campos = {
      ...camposDaPromocao(p),
      escopo: { lojaIds: lojasGravadas(anterior), origemIds: origensDoEscopo(p) },
    };
    deps.promocoes.editar(lote, id, anterior, campos, { acao: 'editar' });
  });

export const alternarAtivoDaPromocao = (deps: DependenciasDasPromocoes, id: string, ativoAtual: boolean) =>
  editarDoCache(deps.unidadeDeTrabalho, deps.promocoes, id, (lote, anterior) => {
    deps.promocoes.editar(lote, id, anterior, { ativo: !ativoAtual }, { acao: 'editar' });
  });

/** Exclusão lógica; a promoção excluída também sai de `ativo`. */
export const excluirPromocao = (deps: DependenciasDasPromocoes, id: string) =>
  editarDoCache(deps.unidadeDeTrabalho, deps.promocoes, id, (lote, anterior) => {
    deps.promocoes.excluir(lote, id, anterior, { acao: 'excluir' }, { ativo: false });
  });
