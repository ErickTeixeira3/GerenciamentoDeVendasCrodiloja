// O formato de hoje da lista de promoções (F13-T01; D-84, D-97; provisório até a F13-T05): o adaptador que estava na
// infra (`promocaoParaTelaV1`) monta, das entidades da sessão, o que o PDV ainda recebe: só as não excluídas, as ativas
// primeiro e depois por nome, com `tipoDesconto` (`pct`/`val`) e `valorDesconto` (% ou reais). Desde a F13-T04, a aba de
// promoções lê as entidades, e "todas as origens" é `null`, sem o sentinela (AGENTS §2.15): o `promocaoDeLegado` do
// PDV lê `null` como todas.
import { ajusteParaTelaV1 } from '@plataforma/dominio/ajusteDaTelaV1';
import { listaDaTelaV1 } from '@plataforma/ui/dados/listaDaTelaV1';
import type { ListaDeTelaV1, ObjetoDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import type { PromocaoCadastrada } from '../dominio/promocao';

const compararPromocoes = (a: PromocaoCadastrada, b: PromocaoCadastrada): number => {
  if (a.ativo !== b.ativo) return a.ativo ? -1 : 1;
  return a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' });
};

function promocaoParaTelaV1(p: PromocaoCadastrada): ObjetoDeTelaV1 {
  const desconto = ajusteParaTelaV1(p.desconto);
  return {
    id: p.id,
    nome: p.nome,
    ativo: p.ativo,
    tipoAlvo: p.tipoAlvo,
    alvoIds: [...p.alvoIds],
    quantidadeMinima: p.quantidadeMinima,
    modoAplicacao: p.modoAplicacao,
    ...(p.ordem === undefined ? {} : { ordem: p.ordem }),
    excluido: p.excluido,
    tipoDesconto: desconto.tipo,
    valorDesconto: desconto.valor,
    origemIds: p.origemIds ? [...p.origemIds] : null,
  };
}

export const promocoesParaTelaV1 = (promocoes: readonly PromocaoCadastrada[]): ListaDeTelaV1 =>
  listaDaTelaV1([...promocoes].sort(compararPromocoes).map(promocaoParaTelaV1));
