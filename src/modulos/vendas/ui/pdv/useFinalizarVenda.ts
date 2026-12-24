// Finalizar a venda do PDV (F5-T03.b1; antes `handleFinalizeSale` do `PDVView.jsx` e `createSale` da fachada;
// PDVVEN-20 a PDVVEN-28; M10). Enquanto a venda é gravada, `gravando` trava o carrinho (quem usa o hook não deixa
// mudar itens, desconto nem forma) e um 2º toque em "Finalizar" é ignorado. Gravada, sai do carrinho só o que foi
// vendido (`descartarVendaEnviada`) e a observação, que foi com a venda; antes, o carrinho inteiro era limpo e um
// item posto durante a gravação sumia. Desde a F13-T05 (AF-27), a venda vai com o id do rascunho (`vendaId`): se ela
// já foi gravada no aparelho (o carrinho não chegou a ser limpo), o envio não cria outra, e o carrinho é limpo como
// depois de uma venda. Desde a F13-T06 (AF-25), o tipo da venda é o do PDV (`VendaDoPdvV2`), o único que o
// `registrar` aceita.
import { centavos, ZERO } from '@plataforma/dominio/dinheiro';
import type { ErroApp, Result } from '@plataforma/dominio/erros';
import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import { useAsyncAction } from '@plataforma/ui/hooks/useAsyncAction';
import type { VendaRegistradaNoAparelho } from '../../aplicacao/vendasV2';
import { descartarVendaEnviada } from '../../dominio/checkout/carrinho';
import type { VendaDoPdvV2 } from '../../dominio/checkout/vendaDoPdvV2';
import { DESCONTO_MANUAL_ZERADO, type RascunhoDoCarrinho, type StoreDoCarrinho } from '../carrinho';
import type { StoreDeVendasPendentes } from '../vendasPendentes';

/** O caso de uso `vendas.registrar` da sessão, com o id da venda do rascunho. */
export type RegistrarVenda = (venda: VendaDoPdvV2, vendaId?: string) => Promise<Result<VendaRegistradaNoAparelho>>;

export interface OpcoesFinalizarVenda {
  readonly vendasPendentes?: StoreDeVendasPendentes;
  readonly registrarErro?: (erro: ErroApp) => void;
  readonly agoraMs?: () => number;
}

export interface FinalizacaoDaVenda {
  /** Grava a venda; devolve o id, ou `null` se falhou (o aviso já foi mostrado) ou se já havia uma gravando. */
  readonly finalizar: (venda: VendaDoPdvV2) => Promise<string | null>;
  readonly gravando: boolean;
}

export function useFinalizarVenda(
  carrinho: StoreDoCarrinho,
  registrar: RegistrarVenda,
  opcoes: OpcoesFinalizarVenda = {},
): FinalizacaoDaVenda {
  const { vendasPendentes, registrarErro, agoraMs = Date.now } = opcoes;
  const { executar, executando } = useAsyncAction(async (venda: VendaDoPdvV2): Promise<string | null> => {
    const estadoInicial = carrinho.getState();
    const enviados = estadoInicial.itens;
    const r = await registrar(venda, estadoInicial.vendaId);
    if (!r.ok) {
      console.error('Erro ao salvar venda:', r.erro);
      toast.error(t('pdv.venda.erro', { mensagem: mensagemDoErro(r.erro) }));
      return null;
    }
    if (r.valor.jaRegistrada) {
      toast.info(t('pdv.venda.jaRegistrada'));
      limparVendida(carrinho, enviados);
      return r.valor.id;
    }
    const rascunhoEnviado = { ...estadoInicial, itens: enviados };
    // A venda do PDV (`vendaDoPdvV2`) leva o total em centavos (AF-03: antes, lia `total`, que ela não tem, e dava 0).
    const total = venda.totalCentavos;
    vendasPendentes?.adicionarPendente({
      id: r.valor.id,
      rascunho: rascunhoEnviado,
      totalCentavos: Number.isInteger(total) ? centavos(total) : ZERO,
      criadaEmMs: agoraMs(),
    });
    void r.valor.noServidor.then((s) => {
      if (s.ok) {
        vendasPendentes?.confirmarPendente(r.valor.id);
        return;
      }
      console.error('Venda recusada pelo servidor:', s.erro.causa ?? s.erro);
      vendasPendentes?.rejeitarPendente(r.valor.id, s.erro.codigo);
      registrarErro?.(s.erro);
      toast.error(t('shell.offline.vendaRecusada', { mensagem: mensagemDoErro(s.erro) }));
    });
    toast.success(t('pdv.venda.registrada'));
    limparVendida(carrinho, enviados);
    return r.valor.id;
  });
  return { finalizar: async (venda) => (await executar(venda)) ?? null, gravando: executando };
}

/** Tira do carrinho o que foi vendido e a observação; o id da venda sai, e o que sobrar ganha outro (AF-27). */
function limparVendida(carrinho: StoreDoCarrinho, enviados: RascunhoDoCarrinho['itens']): void {
  carrinho.encerrarVenda();
  carrinho.alterar('itens', (atuais) => descartarVendaEnviada(atuais, enviados));
  carrinho.alterar('observacao', '');
  if (carrinho.getState().itens.length === 0) {
    carrinho.alterar('descontoManual', DESCONTO_MANUAL_ZERADO);
    carrinho.alterar('descontosDesligados', []);
  }
}
