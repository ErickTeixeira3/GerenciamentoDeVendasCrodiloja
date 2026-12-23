// O formato de hoje das listas do catálogo (F13-T01; D-84, D-97; provisório): os adaptadores que estavam na infra
// (`produtoParaTelaV2` e `classificacaoParaTela`) montam, das entidades da sessão, o que as telas dos módulos de cima
// ainda recebem: só os ativos, em ordem de nome, com o preço e o custo em reais e o estoque dos depósitos da loja
// juntado (com o estoque v2, o total é a soma real dos depósitos, A2). Desde a F13-T02, as telas do catálogo e do
// estoque leem as entidades (`produtos/produtoDaTela.ts`); estas listas ficam para as de preços (F13-T04), do PDV
// (F13-T05) e do histórico (F13-T06), e saem com a última.
import { reaisDeCentavos } from '@plataforma/dominio/dinheiro';
import { compararNomesDaTelaV1, listaDaTelaV1 } from '@plataforma/ui/dados/listaDaTelaV1';
import type { ListaDeTelaV1, ObjetoDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import type { ClassificacaoDoCatalogo, Produto, SaldosDoCatalogo } from '../dominio/entidades';

export const classificacoesParaTelaV1 = (lista: readonly ClassificacaoDoCatalogo[]): ListaDeTelaV1 =>
  listaDaTelaV1(lista.map((c) => ({ id: c.id, nome: c.nome, excluido: c.excluido })).sort(compararNomesDaTelaV1));

function produtoParaTelaV1(p: Produto, saldos: SaldosDoCatalogo): ObjetoDeTelaV1 {
  const estoquePorDeposito: Record<string, number> = {};
  for (const [depositoId, porVariante] of Object.entries(saldos)) {
    const presentes = p.varianteIds.filter((v) => typeof porVariante[v] === 'number');
    if (presentes.length > 0) estoquePorDeposito[depositoId] = presentes.reduce((t, v) => t + (porVariante[v] ?? 0), 0);
  }
  return {
    id: p.id,
    nome: p.nome,
    preco: reaisDeCentavos(p.precoCentavos),
    precoCusto: p.custoCentavos === null ? 0 : reaisDeCentavos(p.custoCentavos),
    categoriaId: p.categoriaId ?? '',
    colecaoId: p.colecaoId ?? '',
    ativo: p.ativo,
    fotoUrl: p.fotoUrl ?? '',
    temFoto: p.temFoto,
    estoque: Object.values(estoquePorDeposito).reduce((t, n) => t + n, 0),
    estoquePorDeposito,
    excluido: p.excluido,
    versao: p.versao,
  };
}

export const produtosParaTelaV1 = (produtos: readonly Produto[], saldos: SaldosDoCatalogo): ListaDeTelaV1 =>
  listaDaTelaV1(produtos.map((p) => produtoParaTelaV1(p, saldos)).sort(compararNomesDaTelaV1));
