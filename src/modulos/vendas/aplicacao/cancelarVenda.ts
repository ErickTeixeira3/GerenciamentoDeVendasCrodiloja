// Cancelar venda (F3-T04; M1, corrigido na F1-T06 e trazido para cá; VENHIS-12). Numa transação: relê a venda e os
// produtos, recusa a venda já cancelada (clique duplo ou outro aparelho) e grava a exclusão lógica com o histórico,
// o estorno de cada item no depósito da venda (base legada no depósito sem entrada, A1) com o evento
// `EstoqueAjustado`, e os contribuidores do lote. Precisa de rede, como hoje.
import { erroApp, falha, sucesso, type Result } from '@plataforma/dominio/erros';
import type { EventoDeDominio } from '@plataforma/dominio/eventos';
import { publicarEventos } from '@plataforma/eventos/registros';
import {
  ESTOQUE_AJUSTADO,
  estoqueDoProdutoDeLegado,
  planejarEstornoV1,
  type EstoqueDoProdutoV1,
} from '@modulos/estoque/publico/dominio';
import { escreverMovimentoV1 } from '@modulos/estoque/publico/aplicacao';
import { VENDA_CANCELADA } from '../dominio/eventos';
import { aplicarContribuidores } from './contribuidores';
import type { DependenciasDeVendas } from './dependencias';
import { depositoDaVenda, linhasDaVenda } from './linhasDaVenda';

export async function cancelarVendaV1(deps: DependenciasDeVendas, vendaId: string): Promise<Result<void>> {
  let eventos: EventoDeDominio[] = [];
  const resultado = await deps.unidadeDeTrabalho.emTransacao(async (t) => {
    eventos = [];
    const alvo = deps.vendas.alvo(vendaId);
    const venda = await t.ler(alvo);
    if (!venda) return falha(erroApp('vendas.naoEncontrada'));
    if (venda['cancelada'] || venda['excluido']) return falha(erroApp('vendas.jaCancelada'));
    const linhas = linhasDaVenda(venda);

    // Numa transação, todas as leituras vêm antes das escritas.
    const estoques = new Map<string, EstoqueDoProdutoV1>();
    for (const produtoId of new Set(linhas.map((l) => l.produtoId).filter(Boolean))) {
      const produto = await t.ler(deps.produtos.alvo(produtoId));
      if (produto) estoques.set(produtoId, estoqueDoProdutoDeLegado(produto));
    }

    const cancelada = VENDA_CANCELADA.criar(vendaId, {});
    t.atualizarParcial(alvo, deps.vendas.camposDeExclusao(cancelada.auditoriaV1, { cancelada: true }));
    eventos.push(cancelada);
    for (const movimento of planejarEstornoV1(linhas, depositoDaVenda(venda), estoques)) {
      const estorno = ESTOQUE_AJUSTADO.criar(movimento.produtoId, {
        motivo: 'ESTORNO_VENDA',
        quantidade: movimento.total?.valor ?? 0,
        vendaId,
      });
      const extras = deps.produtos.camposDeEdicao({}, estorno.auditoriaV1);
      escreverMovimentoV1(t, deps.produtos.alvo(movimento.produtoId), movimento, extras);
      eventos.push(estorno);
    }
    aplicarContribuidores(deps.contribuidores, cancelada, t);
    return sucesso(undefined);
  });
  if (resultado.ok) publicarEventos(deps.assinantes, eventos, deps.aoFalharAssinante);
  return resultado;
}
