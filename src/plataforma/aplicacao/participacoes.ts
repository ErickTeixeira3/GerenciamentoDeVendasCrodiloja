// Participações da conta em empresas e lojas (F4-T01.a; D-47, D-57, D-70, D-71; plano §4.6 e §4.7).
// A porta diz se a conta é admin da plataforma e de que empresas ela é membro, com os papéis e as permissões
// resolvidas. Até a F6 vem de um adaptador v1 fixo (`plataforma/infra/participacoes/v1.ts`); depois, dos documentos
// `Empresas/{empresaId}/Membros/{uid}` (`collectionGroup('Membros')`, a única exceção da regra 13).
import type { Registro } from '../registros/registro';
import {
  pode,
  SEM_PERMISSOES,
  type AcaoDef,
  type Ator,
  type PapelDaEmpresa,
  type PapelDaLoja,
  type Permissoes,
} from '../acesso/acesso';
import type { Result } from '../dominio/erros';

export interface Participacao {
  readonly empresaId: string;
  /** Papel na empresa toda; `null` = só papéis de loja. */
  readonly papelEmpresa: PapelDaEmpresa | null;
  /** Papel por loja (além do da empresa). */
  readonly lojas: Readonly<Record<string, PapelDaLoja>>;
  /** Os grupos resolvidos, como o membro guarda (D-71). */
  readonly permissoes: Permissoes;
}

export interface ParticipacoesDaConta {
  /** Admin da plataforma (claim `plataformaAdmin`, D-57): acessa todas as empresas sem ser membro. */
  readonly admin: boolean;
  readonly participacoes: readonly Participacao[];
  /**
   * As lojas de cada empresa que a conta vê (F4-T06.a): as das empresas em que tem papel na empresa toda e, para o
   * admin, as de todas as empresas. Ausente = nenhuma além das dos papéis de loja. Até a F6, fixo no adaptador v1.
   */
  readonly lojasPorEmpresa?: Readonly<Record<string, readonly string[]>>;
}

/** Uma loja em que a conta pode entrar. */
export interface LojaAcessivel {
  readonly empresaId: string;
  readonly lojaId: string;
}

/**
 * As lojas em que a conta entra (F4-T06.a; plano §4.6): o admin, todas as que vê; o membro, as da empresa toda (com
 * papel na empresa) e as dos papéis de loja. Na ordem das empresas e das lojas, sem repetir.
 */
export function lojasAcessiveis(daConta: ParticipacoesDaConta): LojaAcessivel[] {
  const lojasDe = (empresaId: string) => daConta.lojasPorEmpresa?.[empresaId] ?? [];
  const pares: LojaAcessivel[] = daConta.admin
    ? Object.keys(daConta.lojasPorEmpresa ?? {}).flatMap((empresaId) =>
        lojasDe(empresaId).map((lojaId) => ({ empresaId, lojaId })),
      )
    : daConta.participacoes.flatMap((p) =>
        [...(p.papelEmpresa ? lojasDe(p.empresaId) : []), ...Object.keys(p.lojas)].map((lojaId) => ({
          empresaId: p.empresaId,
          lojaId,
        })),
      );
  const vistas = new Set<string>();
  return pares.filter((l) => {
    const chave = `${l.empresaId}/${l.lojaId}`;
    if (vistas.has(chave)) return false;
    vistas.add(chave);
    return true;
  });
}

export interface FonteDeParticipacoes {
  /** Erros: `rede.indisponivel`, `acesso.negado` e `erro.inesperado`. */
  daConta(uid: string): Promise<Result<ParticipacoesDaConta>>;
}

/** Quem não participa de nada e não é admin: não pode nenhuma ação. */
export const ATOR_SEM_ACESSO: Ator = Object.freeze({ admin: false, permissoes: SEM_PERMISSOES });

/** O ator da conta numa empresa: o admin pode tudo; o membro, os grupos resolvidos; quem não é membro, nada. */
export function atorNaEmpresa(daConta: ParticipacoesDaConta, empresaId: string): Ator {
  if (daConta.admin) return { admin: true, permissoes: SEM_PERMISSOES };
  const participacao = daConta.participacoes.find((p) => p.empresaId === empresaId);
  return participacao ? { admin: false, permissoes: participacao.permissoes } : ATOR_SEM_ACESSO;
}

/** O ator entra na loja? Admin sempre; membro, se algum grupo dele vale nela (na empresa toda ou na própria loja). */
export function acessaLoja(ator: Ator, lojaId: string): boolean {
  if (ator.admin) return true;
  return ator.permissoes.empresa.length > 0 || (ator.permissoes.lojas[lojaId] ?? []).length > 0;
}

/** "Pode fazer esta ação nesta loja?" (D-47), com o ator da sessão. */
export const podeNaLoja = (ator: Ator, acaoId: string, lojaId: string, acoes: Registro<AcaoDef>): boolean =>
  pode(ator, acaoId, lojaId, acoes);
