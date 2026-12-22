// O acesso da plataforma a uma empresa de cliente (F12-T06, AF-20; D-71; plano F8-T12): o admin que não é membro da
// empresa só entra nela depois de gravar o `AcessoDaPlataforma`, com o motivo informado, na auditoria dela. O registro
// vale para a empresa enquanto o app fica aberto nesta conta: trocar de loja na mesma empresa não pede de novo, e
// recarregar a página, entrar pela URL ou pela última loja lembrada pede. O "Acessar" do painel da plataforma e a tela
// de motivo do gate gravam por aqui.
import type { Result } from '@plataforma/dominio/erros';

/** O código do erro de `entrarNaLoja` quando falta registrar o acesso: o gate pede o motivo. */
export const MOTIVO_NECESSARIO = 'acesso.motivoNecessario';

export interface AcessosDaPlataforma {
  /** A conta já registrou, desde que o app abriu, um acesso a esta empresa? */
  registrado(uid: string, empresaId: string): boolean;
  /** Grava o `AcessoDaPlataforma` (motivo validado pelo repositório do admin) e lembra a empresa. */
  registrar(empresaId: string, motivo: string): Promise<Result<void>>;
}

export function criarAcessosDaPlataforma(
  gravar: (empresaId: string, motivo: string) => Promise<Result<void>>,
  uid: () => string,
): AcessosDaPlataforma {
  const feitos = new Set<string>();
  const chave = (conta: string, empresaId: string) => `${conta}/${empresaId}`;
  return {
    registrado: (conta, empresaId) => feitos.has(chave(conta, empresaId)),
    async registrar(empresaId, motivo) {
      const r = await gravar(empresaId, motivo);
      if (r.ok) feitos.add(chave(uid(), empresaId));
      return r;
    },
  };
}
