// Regras de aplicação dos convites (F8-T11; D-48; plano §5.2).
import type { AcaoDef, Ator, PapelDaEmpresa, PapelDaLoja } from '@plataforma/acesso/acesso';
import type { Registro } from '@plataforma/registros/registro';
import { emailValido, normalizarEmail } from '../dominio/senha';
import { escopoDeGestaoDaEquipe } from './membros';

export type SituacaoDoConvite = 'pendente' | 'aceito' | 'expirado' | 'cancelado';

export interface ConviteDaEquipe {
  readonly id: string;
  readonly empresaId: string;
  readonly email: string;
  readonly papelEmpresa: PapelDaEmpresa | null;
  readonly lojas: Readonly<Record<string, PapelDaLoja>>;
  readonly situacao: SituacaoDoConvite | string;
  readonly expiraEm: Date;
  readonly versao: number;
}

export interface EntradaDeConvite {
  readonly email: string;
  readonly papelEmpresa: PapelDaEmpresa | null;
  readonly lojas: Readonly<Record<string, PapelDaLoja>>;
  readonly diasValidade?: number;
}

const MS_POR_DIA = 86_400_000;
export const DIAS_VALIDADE_PADRAO = 7;

export function conviteEstaPendente(convite: Pick<ConviteDaEquipe, 'situacao' | 'expiraEm'>, agora: Date): boolean {
  return convite.situacao === 'pendente' && convite.expiraEm.getTime() > agora.getTime();
}

export function situacaoEfetivaDoConvite(convite: Pick<ConviteDaEquipe, 'situacao' | 'expiraEm'>, agora: Date): string {
  if (convite.situacao === 'pendente' && convite.expiraEm.getTime() <= agora.getTime()) return 'expirado';
  return convite.situacao;
}

export function podeGerirConvite(
  ator: Ator,
  lojaAtualId: string | undefined,
  convite: Pick<ConviteDaEquipe, 'papelEmpresa' | 'lojas'>,
  acoes: Registro<AcaoDef>,
): boolean {
  const escopo = escopoDeGestaoDaEquipe(ator, lojaAtualId, acoes);
  if (escopo === 'empresa') return true;
  if (convite.papelEmpresa !== null) return false;
  if (escopo === 'lojas') return true;
  if (escopo === 'vendedores' && lojaAtualId) {
    const entradas = Object.entries(convite.lojas);
    return entradas.length === 1 && entradas[0]?.[0] === lojaAtualId && entradas[0]?.[1] === 'vendedor';
  }
  return false;
}

export function podeAceitarConvite(
  convite: Pick<ConviteDaEquipe, 'email' | 'situacao' | 'expiraEm'>,
  emailDaConta: string | null,
  agora: Date,
):
  | { readonly ok: true }
  | { readonly ok: false; readonly motivo: 'expirado' | 'cancelado' | 'aceito' | 'emailDiferente' } {
  if (convite.situacao === 'aceito') return { ok: false, motivo: 'aceito' };
  if (convite.situacao === 'cancelado') return { ok: false, motivo: 'cancelado' };
  if (!conviteEstaPendente(convite, agora)) return { ok: false, motivo: 'expirado' };
  if (!emailDaConta || normalizarEmail(emailDaConta) !== normalizarEmail(convite.email)) {
    return { ok: false, motivo: 'emailDiferente' };
  }
  return { ok: true };
}

export function montarNovoConvite(entrada: EntradaDeConvite, agora: Date) {
  const email = normalizarEmail(entrada.email);
  if (!emailValido(email)) return { ok: false as const, erro: 'emailInvalido' as const };
  if (entrada.papelEmpresa === null && Object.keys(entrada.lojas).length === 0) {
    return { ok: false as const, erro: 'semPapel' as const };
  }
  const dias = Math.max(1, Math.min(30, Math.round(entrada.diasValidade ?? DIAS_VALIDADE_PADRAO)));
  const expiraEm = new Date(agora.getTime() + dias * MS_POR_DIA);
  return {
    ok: true as const,
    dados: {
      email,
      papelEmpresa: entrada.papelEmpresa,
      lojas: { ...entrada.lojas },
      situacao: 'pendente' as const,
      expiraEm,
    },
  };
}

export const caminhoDoConvite = (empresaId: string, conviteId: string): string =>
  `/convite/${encodeURIComponent(empresaId)}/${encodeURIComponent(conviteId)}`;
