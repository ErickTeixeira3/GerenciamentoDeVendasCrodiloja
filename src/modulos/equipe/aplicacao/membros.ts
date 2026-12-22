// Regras de aplicação da equipe da empresa e das lojas (F8-T01; D-57, D-71; plano §5.5). Desde a F12-T03 (AF-16, D-93), as
// invariantes valem no caso de uso (`salvarMembro.ts`), contra os membros lidos na transação da gravação.
import {
  PAPEIS_DA_LOJA,
  pode,
  resolverPermissoes,
  SEM_PERMISSOES,
  type AcaoDef,
  type Ator,
  type PapelDaEmpresa,
  type PapelDaLoja,
  type Permissoes,
} from '@plataforma/acesso/acesso';
import type { Registro } from '@plataforma/registros/registro';

export { SEM_PERMISSOES, type PapelDaEmpresa, type PapelDaLoja, type Permissoes };

/** Os papéis de loja: a consulta da equipe de uma loja (D-94) pede os membros com um deles na loja. */
export const PAPEIS_NA_LOJA = Object.keys(PAPEIS_DA_LOJA) as readonly PapelDaLoja[];

export type EscopoDeGestao = 'empresa' | 'lojas' | 'vendedores' | 'nenhum';

export interface MembroDaEquipe {
  readonly uid: string;
  readonly nome: string;
  readonly papelEmpresa: PapelDaEmpresa | null;
  readonly lojas: Readonly<Record<string, PapelDaLoja>>;
  readonly permissoes: Permissoes;
  readonly ativo: boolean;
  readonly excluido?: boolean;
  readonly versao: number;
}

export interface EntradaDeMembro {
  readonly uid: string;
  readonly nome: string;
  readonly papelEmpresa: PapelDaEmpresa | null;
  readonly lojas: Readonly<Record<string, PapelDaLoja>>;
  readonly ativo: boolean;
}

export type ErroDeInvarianteDaEquipe =
  'proprioMembro' | 'titularSoPeloAdmin' | 'semPapel' | 'semTitularAtivo' | 'maisDeUmTitular' | 'lojaSemGestor';

export interface ResultadoDaValidacaoDeEquipe {
  readonly valido: boolean;
  readonly erro?: ErroDeInvarianteDaEquipe;
  readonly lojaSemGestorId?: string;
}

export function escopoDeGestaoDaEquipe(
  ator: Ator,
  lojaAtualId: string | undefined,
  acoes: Registro<AcaoDef>,
): EscopoDeGestao {
  if (ator.admin || pode(ator, 'equipe.gerirEmpresa', lojaAtualId, acoes)) return 'empresa';
  if (pode(ator, 'equipe.gerirLojas', lojaAtualId, acoes)) return 'lojas';
  if (pode(ator, 'equipe.gerirVendedores', lojaAtualId, acoes)) return 'vendedores';
  return 'nenhum';
}

/**
 * A loja a que a equipe vista se limita (F12-T07, D-94): quem administra a equipe da empresa vê todos (`undefined`); o
 * gerente de uma loja, só os membros e os convites da loja aberta, que é o que as regras deixam ele ler.
 */
export const lojaDaEquipeVista = (escopo: EscopoDeGestao, lojaAtualId: string | undefined): string | undefined =>
  escopo === 'empresa' || escopo === 'lojas' ? undefined : lojaAtualId;

const ehVendedorSoDaLoja = (alvo: Pick<EntradaDeMembro, 'papelEmpresa' | 'lojas'>, lojaId: string): boolean => {
  if (alvo.papelEmpresa !== null) return false;
  const entradas = Object.entries(alvo.lojas);
  return entradas.length === 1 && entradas[0]?.[0] === lojaId && entradas[0]?.[1] === 'vendedor';
};

/** Só o admin da plataforma mexe no titular: cria, muda, desativa ou transfere a titularidade (D-93). */
const tocaNoTitular = (...membros: readonly (Pick<EntradaDeMembro, 'papelEmpresa'> | null | undefined)[]) =>
  membros.some((m) => m?.papelEmpresa === 'titular');

export function podeGerirMembro(
  ator: Ator,
  atorUid: string,
  alvo: Pick<EntradaDeMembro, 'uid' | 'papelEmpresa' | 'lojas'>,
  lojaAtualId: string | undefined,
  acoes: Registro<AcaoDef>,
  proximo?: Pick<EntradaDeMembro, 'papelEmpresa' | 'lojas'>,
): boolean {
  if (!ator.admin && alvo.uid === atorUid) return false;
  if (!ator.admin && tocaNoTitular(alvo, proximo)) return false;
  const escopo = escopoDeGestaoDaEquipe(ator, lojaAtualId, acoes);
  if (escopo === 'empresa') return true;
  if (escopo === 'lojas') {
    return alvo.papelEmpresa === null && (proximo === undefined || proximo.papelEmpresa === null);
  }
  if (escopo === 'vendedores' && lojaAtualId) {
    return ehVendedorSoDaLoja(alvo, lojaAtualId) && (proximo === undefined || ehVendedorSoDaLoja(proximo, lojaAtualId));
  }
  return false;
}

const membroEstaAtivo = (m: Pick<MembroDaEquipe, 'ativo' | 'excluido'>) => m.ativo && m.excluido !== true;

export const administraLoja = (m: Pick<MembroDaEquipe, 'papelEmpresa' | 'lojas'>, lojaId: string) =>
  m.papelEmpresa !== null || m.lojas[lojaId] === 'gerente';

export const lojaTemGestor = (
  membrosAtivos: readonly Pick<MembroDaEquipe, 'papelEmpresa' | 'lojas'>[],
  lojaId: string,
) => membrosAtivos.some((m) => administraLoja(m, lojaId));

/**
 * O que se confere só com a mudança e o membro de antes, sem o resto da equipe: ninguém muda o próprio membro, só o
 * admin da plataforma mexe no titular (D-93) e todo membro ativo tem um papel.
 */
export function validarMudancaDoMembro(
  alterado: EntradaDeMembro,
  antes: Pick<MembroDaEquipe, 'papelEmpresa'> | null,
  atorUid: string,
  ehAdmin: boolean,
): ResultadoDaValidacaoDeEquipe {
  if (!ehAdmin && alterado.uid === atorUid) return { valido: false, erro: 'proprioMembro' };
  if (!ehAdmin && tocaNoTitular(alterado, antes)) return { valido: false, erro: 'titularSoPeloAdmin' };
  if (alterado.ativo && alterado.papelEmpresa === null && Object.keys(alterado.lojas).length === 0) {
    return { valido: false, erro: 'semPapel' };
  }
  return { valido: true };
}

/**
 * As invariantes da equipe (§5.3, item 6; D-93) depois da mudança, contra os membros atuais: no caso de uso, os do
 * servidor, lidos na transação da gravação (F12-T03). A mudança não pode quebrar o que ela toca:
 * - se o membro é ou passa a ser titular, a empresa fica com exatamente um titular ativo;
 * - se ele administrava uma loja ativa, a loja continua com quem a administre.
 *
 * O que a mudança não toca fica com o `audit:invariantes`: um dado antigo fora da regra não trava a equipe inteira, e o
 * gerente da loja, que não vê toda a equipe (D-94), só mexe em vendedores, que não mudam nenhuma das duas.
 */
export function validarInvariantesDaEquipe(
  membrosAtuais: readonly MembroDaEquipe[],
  lojasAtivas: readonly string[],
  alterado: EntradaDeMembro,
  atorUid: string,
  ehAdmin: boolean,
): ResultadoDaValidacaoDeEquipe {
  const antes = membrosAtuais.find((m) => m.uid === alterado.uid) ?? null;
  const mudanca = validarMudancaDoMembro(alterado, antes, atorUid, ehAdmin);
  if (!mudanca.valido) return mudanca;
  const proximos = [
    ...membrosAtuais.filter((m) => m.uid !== alterado.uid),
    { ...alterado, permissoes: resolverPermissoes(alterado.papelEmpresa, alterado.lojas), versao: 1 },
  ].filter(membroEstaAtivo);

  if (tocaNoTitular(alterado, antes)) {
    const titulares = proximos.filter((m) => m.papelEmpresa === 'titular').length;
    if (titulares === 0) return { valido: false, erro: 'semTitularAtivo' };
    if (titulares > 1) return { valido: false, erro: 'maisDeUmTitular' };
  }
  const administradas = antes && membroEstaAtivo(antes) ? lojasAtivas.filter((l) => administraLoja(antes, l)) : [];
  const semGestor = administradas.find((lojaId) => !lojaTemGestor(proximos, lojaId));
  return semGestor ? { valido: false, erro: 'lojaSemGestor', lojaSemGestorId: semGestor } : { valido: true };
}

export function montarDadosDoMembro(entrada: EntradaDeMembro) {
  const lojasLimpo: Record<string, PapelDaLoja> = {};
  for (const [lojaId, papel] of Object.entries(entrada.lojas)) lojasLimpo[lojaId] = papel;
  const permissoes = resolverPermissoes(entrada.papelEmpresa, lojasLimpo);
  return {
    uid: entrada.uid.trim(),
    nome: entrada.nome.trim().slice(0, 200),
    papelEmpresa: entrada.papelEmpresa,
    lojas: lojasLimpo,
    permissoes: {
      empresa: [...permissoes.empresa],
      lojas: Object.fromEntries(Object.entries(permissoes.lojas).map(([k, v]) => [k, [...v]])),
    },
    ativo: entrada.ativo,
  };
}
