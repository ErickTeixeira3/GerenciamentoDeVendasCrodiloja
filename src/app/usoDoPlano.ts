// O uso do plano na sessão (F14-T03.b; D-59, D-102; AF-28; plano §4.6, passo 1): com algum limite de cadastro no plano
// e permissão para criar um cadastro com limite, a sessão ouve o `Uso/atual`, para a tela mostrar "N de M" antes de
// salvar. Sem limite de cadastro (o plano `interno`), nada é lido. A conferência que vale antes de gravar lê o uso no
// servidor (`plataforma/infra/limites.ts`); este é só o que a tela mostra.
import { limitesDeCadastro } from '@plataforma/assinatura/assinatura';
import type { ErroApp } from '@plataforma/dominio/erros';
import { podeNaSessao, type StoreDaSessao } from '@plataforma/ui/sessao/store';

/**
 * As ações que criam um cadastro com limite, as mesmas que as regras deixam ler o `Uso/atual` (D-102): ver o plano,
 * criar lojas, gerir a equipe da empresa, das lojas e os vendedores, e editar o catálogo e os depósitos.
 */
export const ACOES_QUE_LEEM_O_USO: readonly string[] = [
  'assinatura.ver',
  'loja.criar',
  'equipe.gerirEmpresa',
  'equipe.gerirLojas',
  'equipe.gerirVendedores',
  'catalogo.editar',
  'deposito.editar',
];

type UsoLido = Readonly<Record<string, unknown>> | null;

/** Ouve o `Uso/atual` da empresa; devolve o cancelamento. */
export type OuvirUso = (aoMudar: (uso: UsoLido) => void, aoFalhar: (erro: ErroApp) => void) => () => void;

/**
 * Liga o listener do `Uso/atual` quando há o que mostrar, pelos limites, pelo ator e pelas ações da sessão, e entrega o
 * uso à sessão (`null` depois de uma falha). Devolve o cancelamento.
 */
export function ouvirUsoDoPlano(sessao: StoreDaSessao, ouvir: OuvirUso): () => void {
  const estado = sessao.getState();
  if (limitesDeCadastro(estado.limites).length === 0) return () => undefined;
  if (!ACOES_QUE_LEEM_O_USO.some((acao) => podeNaSessao(acao)(estado))) return () => undefined;
  return ouvir(
    (uso) => sessao.getState().receberUso(uso ?? {}),
    (erro) => {
      console.error('Erro ao escutar o uso do plano:', erro.causa ?? erro);
      sessao.getState().receberUso(null);
    },
  );
}
