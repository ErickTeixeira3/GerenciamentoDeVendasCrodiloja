// Regras de aplicação da equipe da empresa e das lojas (F8-T01; D-57, D-71; plano §5.5).
import {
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

export type ErroDeInvarianteDaEquipe = 'proprioMembro' | 'semPapel' | 'semTitularAtivo' | 'lojaSemGestor';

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

const ehVendedorSoDaLoja = (alvo: Pick<EntradaDeMembro, 'papelEmpresa' | 'lojas'>, lojaId: string): boolean => {
  if (alvo.papelEmpresa !== null) return false;
  const entradas = Object.entries(alvo.lojas);
  return entradas.length === 1 && entradas[0]?.[0] === lojaId && entradas[0]?.[1] === 'vendedor';
};

export function podeGerirMembro(
  ator: Ator,
  atorUid: string,
  alvo: Pick<EntradaDeMembro, 'uid' | 'papelEmpresa' | 'lojas'>,
  lojaAtualId: string | undefined,
  acoes: Registro<AcaoDef>,
  proximo?: Pick<EntradaDeMembro, 'papelEmpresa' | 'lojas'>,
): boolean {
  if (!ator.admin && alvo.uid === atorUid) return false;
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

export function validarInvariantesDaEquipe(
  membrosAtuais: readonly MembroDaEquipe[],
  lojasAtivas: readonly string[],
  alterado: EntradaDeMembro,
  atorUid: string,
  ehAdmin: boolean,
): ResultadoDaValidacaoDeEquipe {
  if (!ehAdmin && alterado.uid === atorUid) return { valido: false, erro: 'proprioMembro' };
  if (alterado.ativo && alterado.papelEmpresa === null && Object.keys(alterado.lojas).length === 0) {
    return { valido: false, erro: 'semPapel' };
  }
  const proximos = [
    ...membrosAtuais.filter((m) => m.uid !== alterado.uid),
    { ...alterado, permissoes: resolverPermissoes(alterado.papelEmpresa, alterado.lojas), versao: 1 },
  ].filter(membroEstaAtivo);

  if (!proximos.some((m) => m.papelEmpresa === 'titular')) return { valido: false, erro: 'semTitularAtivo' };
  const semGestor = lojasAtivas.find((lojaId) => !lojaTemGestor(proximos, lojaId));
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
