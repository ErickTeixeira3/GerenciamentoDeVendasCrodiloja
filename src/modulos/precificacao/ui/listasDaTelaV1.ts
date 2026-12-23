// O formato de hoje da lista de regras de preço (F13-T01; D-84, D-97; provisório): o adaptador que estava na infra
// (`regraParaTelaV1`) monta, das entidades da sessão, o que o PDV (até a F13-T05) e o histórico (até a F13-T06) ainda
// recebem: só as não excluídas, na ordem lida, com `eventoId`/`origemId`, o nome da origem (das origens da sessão),
// `nomeRegra`, os ajustes `{ tipo, valor }` e os preços em reais. Desde a F13-T04, a aba de regras lê as entidades.
import type { Origem } from '@modulos/origens/publico/dominio';
import { ajusteParaTelaV1 } from '@plataforma/dominio/ajusteDaTelaV1';
import { reaisDeCentavos, type Centavos } from '@plataforma/dominio/dinheiro';
import { listaDaTelaV1 } from '@plataforma/ui/dados/listaDaTelaV1';
import type { ListaDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import type { RegraCadastrada } from '../dominio/regra';

const emReais = (mapa: Readonly<Record<string, Centavos>>): Record<string, number> =>
  Object.fromEntries(Object.entries(mapa).map(([id, c]) => [id, reaisDeCentavos(c)]));

export function regrasParaTelaV1(regras: readonly RegraCadastrada[], origens: readonly Origem[]): ListaDeTelaV1 {
  const nomes = new Map(origens.map((o) => [o.id, o.nome]));
  return listaDaTelaV1(
    regras.map((r) => {
      const origemNome = nomes.get(r.id) ?? '';
      return {
        id: r.id,
        eventoId: r.id,
        origemId: r.id,
        eventoNome: origemNome,
        origemNome,
        nome: r.nome,
        nomeRegra: r.nome,
        ativo: r.ativo,
        excluido: r.excluido,
        comissaoPadrao: r.comissao ? ajusteParaTelaV1(r.comissao) : null,
        descontoPadrao: r.descontoPadrao ? ajusteParaTelaV1(r.descontoPadrao) : null,
        precosPorCategoria: emReais(r.precosPorCategoria),
        precosPorColecao: emReais(r.precosPorColecao),
        precosPorProduto: emReais(r.precosPorProduto),
      };
    }),
  );
}
