// Editar venda (F3-T04; corrige M2; VENEDI-13). Numa transação: relê a venda gravada (não a cópia que a tela abriu),
// recusa a venda cancelada, registra o que mudou (evento `VendaEditada`) e aplica a diferença de estoque por produto
// no depósito original da venda (base legada no depósito sem entrada, A1), ignorando produto que não existe mais.
// Precisa de rede, como o cancelamento.
import { erroApp, falha, sucesso, type Result } from '@plataforma/dominio/erros';
import type { EventoDeDominio } from '@plataforma/dominio/eventos';
import { publicarEventos } from '@plataforma/eventos/registros';
import {
  diferencaDaEdicaoV1,
  estoqueDoProdutoDeLegado,
  planejarEdicaoV1,
  type EstoqueDoProdutoV1,
} from '@modulos/estoque/publico/dominio';
import { escreverMovimentoV1 } from '@modulos/estoque/publico/aplicacao';
import { VENDA_EDITADA, vendaEditadaDeV1 } from '../dominio/eventos';
import { aplicarContribuidores } from './contribuidores';
import type { DependenciasDeVendas } from './dependencias';
import { depositoDaVenda, linhasDaVenda } from './linhasDaVenda';
import type { DocumentoDaVendaV1 } from './registrarVenda';

export async function editarVendaV1(
  deps: DependenciasDeVendas,
  vendaId: string,
  editada: DocumentoDaVendaV1,
): Promise<Result<void>> {
  let eventos: EventoDeDominio[] = [];
  const resultado = await deps.unidadeDeTrabalho.emTransacao(async (t) => {
    eventos = [];
    const alvo = deps.vendas.alvo(vendaId);
    const original = await t.ler(alvo);
    if (!original) return falha(erroApp('vendas.naoEncontrada'));
    if (original['cancelada'] || original['excluido']) return falha(erroApp('vendas.canceladaNaoEdita'));

    const diferencas = diferencaDaEdicaoV1(linhasDaVenda(original), linhasDaVenda(editada));
    const estoques = new Map<string, EstoqueDoProdutoV1>();
    for (const { produtoId } of diferencas) {
      const produto = await t.ler(deps.produtos.alvo(produtoId));
      if (produto) estoques.set(produtoId, estoqueDoProdutoDeLegado(produto));
    }

    const evento = VENDA_EDITADA.criar(vendaId, vendaEditadaDeV1(original, editada));
    t.atualizarParcial(alvo, deps.vendas.camposDeEdicao({ ...editada }, evento.auditoriaV1));
    const depositoId = depositoDaVenda(editada) ?? depositoDaVenda(original);
    const metadados = deps.produtos.metadadosDeEdicao();
    for (const movimento of planejarEdicaoV1(diferencas, depositoId, estoques)) {
      escreverMovimentoV1(t, deps.produtos.alvo(movimento.produtoId), movimento, metadados);
    }
    aplicarContribuidores(deps.contribuidores, evento, t);
    eventos = [evento];
    return sucesso(undefined);
  });
  if (resultado.ok) publicarEventos(deps.assinantes, eventos, deps.aoFalharAssinante);
  return resultado;
}
