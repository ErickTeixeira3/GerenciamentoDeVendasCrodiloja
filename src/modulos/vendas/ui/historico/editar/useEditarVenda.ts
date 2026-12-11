// O formulário de edição da venda (F5-T04.b; antes o estado e os handlers do `EditSaleModal.jsx`; VENEDI-01 a
// VENEDI-14; M12, M19, A9). Iniciado uma vez por venda, ao montar (o modal monta com a chave da venda): uma mudança
// na lista de vendas não apaga o que está sendo editado (M12). Os cálculos são os da edição v1 no domínio; a taxa da
// venda original continua copiada (A9, até a F7-T04) e o produto novo entra pelo preço de tabela (M19).
import { useMemo, useState } from 'react';

import { diferencaDaEdicaoV1, type LinhaDeEstoqueV1 } from '@modulos/estoque/publico/dominio';
import { centavosDeReais, reaisDeCentavos, type Centavos } from '@plataforma/dominio/dinheiro';
import type { Result } from '@plataforma/dominio/erros';
import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import type { ObjetoDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import { useAsyncAction } from '@plataforma/ui/hooks/useAsyncAction';
import type { DocumentoDaVendaV1 } from '../../../aplicacao/registrarVenda';
import {
  editarPrecoV1,
  editarQuantidadeV1,
  itemDaEdicaoDeLegado,
  itemGravadoDaEdicaoV1,
  itemNovoDaEdicaoV1,
  naturezaDaEdicaoV1,
  totaisDaEdicaoV1,
  type ItemDaEdicao,
} from '../../../dominio/edicao/edicaoV1';
import { produtoDoCarrinhoDeLegado } from '../../../dominio/checkout/vendaDoPdvV1';

/** O caso de uso `vendas.editar` da sessão. */
export type EditarVenda = (vendaId: string, venda: DocumentoDaVendaV1) => Promise<Result<void>>;

/** A origem como a lista de hoje a guarda: o nome pode faltar. */
export interface OrigemDaEdicao {
  readonly id: string;
  readonly nome?: string | undefined;
}

const texto = (valor: unknown): string => (typeof valor === 'string' ? valor : '');
const listaDe = (valor: unknown): readonly Readonly<Record<string, unknown>>[] =>
  Array.isArray(valor) ? (valor as Readonly<Record<string, unknown>>[]) : [];

export function useEditarVenda(
  venda: ObjetoDeTelaV1,
  origens: readonly OrigemDaEdicao[],
  editar: EditarVenda,
  aoFechar: () => void,
) {
  // M12: o estado nasce da venda uma vez só.
  const [origemId, setOrigemId] = useState(() => texto(venda['eventoId']));
  const [forma, setForma] = useState(() => texto(venda['formaPagamento']) || 'pix');
  const [observacoes, setObservacoes] = useState(() => texto(venda['observacoes']));
  const [desconto, setDesconto] = useState(() => Number(venda['desconto'] || 0));
  const [itens, setItens] = useState<readonly ItemDaEdicao[]>(() => listaDe(venda['itens']).map(itemDaEdicaoDeLegado));

  const descontoCentavos = centavosDeReais(Number(desconto || 0));
  const totais = useMemo(
    () =>
      totaisDaEdicaoV1(itens, descontoCentavos, {
        taxaCentavos: centavosDeReais(Number(venda['taxaPagamento']) || 0),
        tinhaLiquido: venda['valorLiquido'] !== undefined,
      }),
    [itens, descontoCentavos, venda],
  );
  // A prévia do estoque é a mesma conta da gravação.
  const previa = useMemo(
    () => diferencaDaEdicaoV1(listaDe(venda['itens']) as unknown as readonly LinhaDeEstoqueV1[], itens),
    [venda, itens],
  );

  const { executar, executando: salvando } = useAsyncAction(async () => {
    if (itens.length === 0) {
      toast.error(t('vendas.editar.semItens'));
      return;
    }
    if (!origemId) {
      toast.error(t('vendas.editar.semOrigem'));
      return;
    }
    const origem = origens.find((o) => o.id === origemId);
    const nomeDaOrigem = origem?.nome || texto(venda['origemNome']) || texto(venda['eventoNome']) || 'Origem';
    const natureza = naturezaDaEdicaoV1(descontoCentavos, centavosDeReais(Number(venda['desconto'] || 0)));
    const novoDesconto = reaisDeCentavos(descontoCentavos);
    const auditoriaAnterior = (venda['auditoriaDesconto'] as Readonly<Record<string, unknown>> | undefined) ?? null;
    const auditoriaDesconto = natureza
      ? {
          ...auditoriaAnterior,
          valorTotalDesconto: novoDesconto,
          natureza,
          foiEditadoManualmente: true,
          inputInformado: { tipo: 'val', valor: novoDesconto },
        }
      : auditoriaAnterior;
    const editada: DocumentoDaVendaV1 = {
      eventoId: origemId,
      eventoNome: nomeDaOrigem,
      origemId,
      origemNome: nomeDaOrigem,
      formaPagamento: forma,
      taxaPagamento: venda['taxaPagamento'] || 0,
      taxaPagamentoConfig: venda['taxaPagamentoConfig'] || null,
      valorLiquido: reaisDeCentavos(totais.liquidoCentavos),
      observacoes: observacoes.trim(),
      desconto: novoDesconto,
      auditoriaDesconto,
      subtotal: reaisDeCentavos(totais.subtotalCentavos),
      valorTotal: reaisDeCentavos(totais.totalCentavos),
      itens: itens.map(itemGravadoDaEdicaoV1),
    };
    const r = await editar(venda.id, editada);
    if (!r.ok) {
      console.error('Erro ao atualizar venda:', r.erro);
      toast.error(t('vendas.editar.erro', { mensagem: mensagemDoErro(r.erro) }));
      return;
    }
    toast.success(t('vendas.editar.salva'));
    aoFechar();
  });

  const naPosicao = (posicao: number, mudar: (item: ItemDaEdicao) => ItemDaEdicao) =>
    setItens((atuais) => atuais.map((item, i) => (i === posicao ? mudar(item) : item)));

  return {
    origemId,
    escolherOrigem: setOrigemId,
    forma,
    escolherForma: setForma,
    observacoes,
    escreverObservacoes: setObservacoes,
    desconto,
    /** O campo em R$; negativo ou inválido vira 0. */
    digitarDesconto: (valor: string) => setDesconto(Math.max(0, Number(valor) || 0)),
    zerarDesconto: () => setDesconto(0),
    itens,
    /** Quantidade mínima 1; inválida vira 1 (VENEDI-05). */
    alterarQuantidade: (posicao: number, quantidade: number) =>
      naPosicao(posicao, (item) => editarQuantidadeV1(item, quantidade)),
    /** O preço digitado passa a ser manual (`EDICAO_MANUAL`). */
    alterarPreco: (posicao: number, valor: string) => {
      const preco: Centavos = centavosDeReais(Math.max(0, Number(valor) || 0));
      naPosicao(posicao, (item) => editarPrecoV1(item, preco));
    },
    remover: (posicao: number) => setItens((atuais) => atuais.filter((_, i) => i !== posicao)),
    /** Já na venda, soma 1; senão entra pelo preço de tabela (M19). */
    adicionar: (produto: ObjetoDeTelaV1) =>
      setItens((atuais) => {
        const posicao = atuais.findIndex((item) => item.produtoId === produto.id);
        if (posicao >= 0)
          return atuais.map((item, i) => (i === posicao ? editarQuantidadeV1(item, item.quantidade + 1) : item));
        return [...atuais, itemNovoDaEdicaoV1(produtoDoCarrinhoDeLegado(produto))];
      }),
    totais,
    previa,
    salvando,
    salvar: () => void executar(),
  };
}

export type EdicaoDaVenda = ReturnType<typeof useEditarVenda>;
