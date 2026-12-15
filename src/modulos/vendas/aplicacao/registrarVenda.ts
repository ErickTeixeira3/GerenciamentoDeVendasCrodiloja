// Registrar venda (F3-T04; corrige A6; PDVVEN-*). O id é gerado no aparelho e a venda, a baixa do estoque, os
// contribuidores e o evento `VendaRegistrada` vão num único lote, aplicado no cache local na hora: a venda fica
// registrada mesmo sem rede, e a confirmação do servidor chega à parte (`noServidor`). A base do depósito sem
// entrada vem do produto no cache, sem leitura de rede, como hoje (A1 continua até a M008).
import { idDaAuditoria } from '@plataforma/dominio/auditoria';
import { sucesso, type Result } from '@plataforma/dominio/erros';
import { publicarEventos } from '@plataforma/eventos/registros';
import {
  estoqueDoProdutoDeLegado,
  planejarBaixaDaVendaV1,
  type EstoqueDoProdutoV1,
} from '@modulos/estoque/publico/dominio';
import { escreverMovimentoV1 } from '@modulos/estoque/publico/aplicacao';
import { VENDA_REGISTRADA, vendaRegistradaDeV1 } from '../dominio/eventos';
import { aplicarContribuidores } from './contribuidores';
import type { DependenciasDeVendas } from './dependencias';
import { depositoDaVenda, linhasDaVenda } from './linhasDaVenda';

export interface VendaRegistradaNoAparelho {
  readonly id: string;
  /** Resolve quando o servidor confirma ou recusa a venda; sem rede, fica pendente até a volta da conexão. */
  readonly noServidor: Promise<Result<void>>;
}

/** O documento da venda no formato de hoje (`vendaDoPdvV1`), em reais. */
export type DocumentoDaVendaV1 = Readonly<Record<string, unknown>>;

export async function registrarVendaV1(
  deps: DependenciasDeVendas,
  venda: DocumentoDaVendaV1,
): Promise<Result<VendaRegistradaNoAparelho>> {
  const linhas = linhasDaVenda(venda);
  const depositoId = depositoDaVenda(venda);

  const estoques = new Map<string, EstoqueDoProdutoV1>();
  if (depositoId) {
    for (const produtoId of new Set(linhas.map((l) => l.produtoId).filter(Boolean))) {
      const produto = await deps.produtos.lerDoCache(produtoId);
      if (produto) estoques.set(produtoId, estoqueDoProdutoDeLegado(produto));
    }
  }

  const dados = vendaRegistradaDeV1(venda);
  const lote = deps.unidadeDeTrabalho.lote();
  const id = deps.vendas.criarNoLote(
    lote,
    { ...venda, appVersao: deps.appVersao },
    VENDA_REGISTRADA.auditoriaV1(dados),
  );
  const evento = VENDA_REGISTRADA.criar(id, dados);
  const metadados = deps.produtos.metadadosDeEdicao();
  for (const movimento of planejarBaixaDaVendaV1(linhas, depositoId, estoques)) {
    escreverMovimentoV1(lote, deps.produtos.alvo(movimento.produtoId), movimento, metadados);
  }
  aplicarContribuidores(deps.contribuidores, evento, lote);
  // O cancelamento não devolve a contagem do mês (D-59, Q-30); a operação é a auditoria da venda (D-74).
  deps.contadorDeUso.contar(lote, {
    recurso: 'vendasMes',
    quantidade: 1,
    em: deps.relogio.agora(),
    operacao: idDaAuditoria('Venda', id, 1),
  });

  const envio = lote.enviar();
  if (!envio.ok) return envio;
  publicarEventos(deps.assinantes, [evento], deps.aoFalharAssinante);
  return sucesso({ id, noServidor: envio.valor.noServidor });
}
