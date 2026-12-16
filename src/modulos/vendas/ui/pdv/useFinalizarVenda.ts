// Finalizar a venda do PDV (F5-T03.b1; antes `handleFinalizeSale` do `PDVView.jsx` e `createSale` da fachada;
// PDVVEN-20 a PDVVEN-28; M10). Enquanto a venda é gravada, `gravando` trava o carrinho (quem usa o hook não deixa
// mudar itens, desconto nem forma) e um 2º toque em "Finalizar" é ignorado. Gravada, sai do carrinho só o que foi
// vendido (`descartarVendaEnviada`) e a observação, que foi com a venda; antes, o carrinho inteiro era limpo e um
// item posto durante a gravação sumia.
import type { Result } from '@plataforma/dominio/erros';
import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import { useAsyncAction } from '@plataforma/ui/hooks/useAsyncAction';
import type { DocumentoDaVendaV1, VendaRegistradaNoAparelho } from '../../aplicacao/vendasV2';
import { descartarVendaEnviada } from '../../dominio/checkout/carrinho';
import { DESCONTO_MANUAL_ZERADO, type StoreDoCarrinho } from '../carrinho';

/** O caso de uso `vendas.registrar` da sessão. */
export type RegistrarVenda = (venda: DocumentoDaVendaV1) => Promise<Result<VendaRegistradaNoAparelho>>;

export interface FinalizacaoDaVenda {
  /** Grava a venda; devolve o id, ou `null` se falhou (o aviso já foi mostrado) ou se já havia uma gravando. */
  readonly finalizar: (venda: DocumentoDaVendaV1) => Promise<string | null>;
  readonly gravando: boolean;
}

export function useFinalizarVenda(carrinho: StoreDoCarrinho, registrar: RegistrarVenda): FinalizacaoDaVenda {
  const { executar, executando } = useAsyncAction(async (venda: DocumentoDaVendaV1): Promise<string | null> => {
    const enviados = carrinho.getState().itens;
    const r = await registrar(venda);
    if (!r.ok) {
      console.error('Erro ao salvar venda:', r.erro);
      toast.error(t('pdv.venda.erro', { mensagem: mensagemDoErro(r.erro) }));
      return null;
    }
    // A venda já está no aparelho; a recusa do servidor (regras, por exemplo) só vai para o console, como antes.
    void r.valor.noServidor.then((s) => {
      if (!s.ok) console.error('Venda recusada pelo servidor:', s.erro.causa ?? s.erro);
    });
    toast.success(t('pdv.venda.registrada'));
    carrinho.alterar('itens', (atuais) => descartarVendaEnviada(atuais, enviados));
    carrinho.alterar('observacao', '');
    if (carrinho.getState().itens.length === 0) {
      carrinho.alterar('descontoManual', DESCONTO_MANUAL_ZERADO);
      carrinho.alterar('descontosDesligados', []);
    }
    return r.valor.id;
  });
  return { finalizar: async (venda) => (await executar(venda)) ?? null, gravando: executando };
}
