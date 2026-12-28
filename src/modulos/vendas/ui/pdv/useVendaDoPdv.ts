// O estado e as ações da venda no PDV (F5-T03.b2, F7-T02; PDVVEN-01 a PDVVEN-29; M6 e M10 corrigidos).
// O carrinho é o rascunho da sessão (D-24); os cálculos são os do `checkout@2` no domínio (D-09 a D-12, D-31);
// a gravação é a do `useFinalizarVenda`, com o carrinho travado enquanto grava (M10). Desde a F13-T05, lê as entidades
// da sessão (produtos, origens, regras, promoções e formas), sem os conversores do formato de tela v1.
import { useEffect, useEffectEvent, useMemo } from 'react';

import type { Produto } from '@modulos/catalogo/publico/dominio';
import { depositoPadrao, depositosEmOrdem, type Deposito } from '@modulos/estoque/publico/dominio';
import { origensEmOrdem, type Origem } from '@modulos/origens/publico/dominio';
import {
  configDePagamentosDasFormas,
  type ConfigDePagamentos,
  type ConfiguracaoDasFormas,
} from '@modulos/pagamentos/publico/dominio';
import {
  itemPrecificavelDoProduto,
  regrasDaVenda,
  resolverRegraAtiva,
  type RegraCadastrada,
  type RegraDePreco,
} from '@modulos/precificacao/publico/dominio';
import { promocoesDaVenda, type PromocaoCadastrada } from '@modulos/promocoes/publico/dominio';
import type { ErroApp } from '@plataforma/dominio/erros';
import { bp, bpDePercentual, centavosDeReais, ZERO, type Ajuste, type Centavos } from '@plataforma/dominio/dinheiro';
import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import { confirmDialog } from '@plataforma/ui/confirmacao/confirmar';
import {
  adicionarAoCarrinho,
  alterarQuantidade as alterarQuantidadeNoCarrinho,
  produtoDoCarrinho,
  quantidadeDeItens,
  reprecificarCarrinho,
  type ItemDoCarrinho,
} from '../../dominio/checkout/carrinho';
import { calcularCheckoutV2, type ResultadoDoCheckoutV2 } from '../../dominio/checkout/checkoutV2';
import { depositoDaVendaV1 } from '../../dominio/checkout/checkoutV1';
import { vendaDoPdvV2 } from '../../dominio/checkout/vendaDoPdvV2';
import { DESCONTO_MANUAL_ZERADO, type StoreDoCarrinho } from '../carrinho';
import type { StoreDeVendasPendentes } from '../vendasPendentes';
import { useParteDoCarrinho } from '../useCarrinho';
import type { RegistrosDoPdv } from './dependencias';
import { useFinalizarVenda, type RegistrarVenda } from './useFinalizarVenda';

/** A origem do topo (a entidade). */
export type OrigemDoPdv = Origem;

/** As coleções da sessão como entidades, excluídas inclusive. */
export interface EntradaDaVendaDoPdv {
  readonly produtos: readonly Produto[];
  readonly origens: readonly Origem[];
  readonly depositos: readonly Deposito[];
  readonly regras: readonly RegraCadastrada[];
  readonly promocoes: readonly PromocaoCadastrada[];
  readonly formas: ConfiguracaoDasFormas | null;
  readonly origemAtualId: string;
  readonly carrinho: StoreDoCarrinho;
  readonly registrar: RegistrarVenda;
  readonly registros: RegistrosDoPdv;
  /** O e-mail de quem vende, gravado em `criadoPor`. */
  readonly criadoPor: string;
  readonly vendasPendentes?: StoreDeVendasPendentes;
  readonly registrarErro?: (erro: ErroApp) => void;
}

/** O que o modal "Venda Registrada!" mostra. */
export interface VendaRegistrada {
  readonly id: string;
  readonly totalCentavos: Centavos;
  readonly unidades: number;
  readonly forma: string;
}

export interface VendaDoPdv {
  readonly itens: readonly ItemDoCarrinho[];
  readonly quantidades: ReadonlyMap<string, number>;
  readonly unidades: number;
  readonly checkout: ResultadoDoCheckoutV2;
  readonly pagamentos: ConfigDePagamentos;
  readonly descontoManual: Ajuste;
  readonly descontosDesligados: readonly string[];
  readonly forma: string;
  readonly regra: RegraDePreco | null;
  /** A origem do topo; sem nenhuma escolhida, a 1ª da lista (como hoje). */
  readonly origem: OrigemDoPdv | undefined;
  /** O nome do depósito ligado à origem, quando ele existe. */
  readonly depositoDaOrigem: string | null;
  readonly gravando: boolean;
  adicionar(produto: Produto): void;
  alterarQuantidade(produtoId: string, delta: number): void;
  limpar(): void;
  mudarDescontoManual(valor: number): void;
  alternarModoDescontoManual(): void;
  alternarDescontoAutomatico(chave: string): void;
  definirTodosDescontosAutomaticos(ligados: boolean): void;
  escolherForma(forma: string): void;
  /** Grava a venda; devolve o resumo, ou `null` se não gravou (o aviso já foi mostrado). */
  finalizar(): Promise<VendaRegistrada | null>;
}

export function useVendaDoPdv(entrada: EntradaDaVendaDoPdv): VendaDoPdv {
  const {
    produtos,
    origens,
    depositos,
    regras,
    promocoes,
    formas,
    origemAtualId,
    carrinho,
    registrar,
    registros,
    vendasPendentes,
    registrarErro,
  } = entrada;
  const { formasDePagamento, elosDePreco, estrategiasDePromocao } = registros;

  const listaDeOrigens = useMemo(() => origensEmOrdem(origens), [origens]);
  const origem = listaDeOrigens.find((o) => o.id === origemAtualId) ?? listaDeOrigens[0];
  const listaDeDepositos = useMemo(() => depositosEmOrdem(depositos), [depositos]);
  const depositoDaOrigem = origem?.depositoId
    ? (listaDeDepositos.find((d) => d.id === origem.depositoId)?.nome ?? null)
    : null;
  const origemId = origem?.id ?? null;
  const regra = useMemo(
    () => resolverRegraAtiva(regrasDaVenda(regras, origens), origemId),
    [regras, origens, origemId],
  );

  const [itens, setItens] = useParteDoCarrinho(carrinho, 'itens');
  const [forma, setForma] = useParteDoCarrinho(carrinho, 'formaDePagamento');
  const [observacao, setObservacao] = useParteDoCarrinho(carrinho, 'observacao');
  const [descontoManual, setDescontoManual] = useParteDoCarrinho(carrinho, 'descontoManual');
  const [descontosDesligados, setDescontosDesligados] = useParteDoCarrinho(carrinho, 'descontosDesligados');
  const { finalizar: gravar, gravando } = useFinalizarVenda(carrinho, registrar, {
    ...(vendasPendentes ? { vendasPendentes } : {}),
    ...(registrarErro ? { registrarErro } : {}),
  });

  const pagamentos = useMemo(() => configDePagamentosDasFormas(formas, formasDePagamento), [formas, formasDePagamento]);
  const promocoesDoDominio = useMemo(() => promocoesDaVenda(promocoes), [promocoes]);
  const checkout = useMemo(
    () =>
      calcularCheckoutV2(itens, {
        contexto: { origemId, regra, promocoes: promocoesDoDominio, pagamentos, formaId: forma },
        descontoManual,
        descontosDesligados,
        estrategiasDePromocao,
        formas: formasDePagamento,
      }),
    [
      itens,
      origemId,
      regra,
      promocoesDoDominio,
      pagamentos,
      forma,
      descontoManual,
      descontosDesligados,
      estrategiasDePromocao,
      formasDePagamento,
    ],
  );

  // Recalcula os preços quando a regra muda e, uma vez, quando os produtos chegam (carrinho restaurado, F4-T01.d).
  const produtosCarregados = produtos.some((p) => !p.excluido);
  const reprecificar = useEffectEvent(() => {
    if (itens.length === 0) return;
    const atuais = new Map(produtos.filter((p) => !p.excluido).map((p) => [p.id, itemPrecificavelDoProduto(p)]));
    setItens((anteriores) => reprecificarCarrinho(anteriores, atuais, regra, elosDePreco));
  });
  useEffect(() => reprecificar(), [regra, produtosCarregados]);

  const quantidades = useMemo(() => new Map(itens.map((i) => [i.produtoId, i.quantidade])), [itens]);
  const unidades = quantidadeDeItens(itens);

  const seLivre =
    <A extends unknown[]>(acao: (...argumentos: A) => void) =>
    (...argumentos: A) => {
      if (!gravando) acao(...argumentos);
    };

  return {
    itens,
    quantidades,
    unidades,
    checkout,
    pagamentos,
    descontoManual,
    descontosDesligados,
    forma,
    regra,
    origem,
    depositoDaOrigem,
    gravando,
    adicionar: seLivre((produto: Produto) =>
      setItens((anteriores) => adicionarAoCarrinho(anteriores, produtoDoCarrinho(produto), regra, elosDePreco)),
    ),
    alterarQuantidade: seLivre((produtoId: string, delta: number) =>
      setItens((anteriores) => alterarQuantidadeNoCarrinho(anteriores, produtoId, delta)),
    ),
    limpar: seLivre(() => {
      setItens([]);
      setObservacao('');
      setDescontoManual(DESCONTO_MANUAL_ZERADO);
      setDescontosDesligados([]);
    }),
    mudarDescontoManual: seLivre((valor: number) => {
      const limpo = Number.isFinite(valor) && valor > 0 ? valor : 0;
      if (descontoManual.modo === 'percentual') {
        const limitado = Math.min(100, limpo);
        if (limpo > 100) toast.warning(t('pdv.desconto.percentualMaximo'));
        setDescontoManual({ modo: 'percentual', bp: bpDePercentual(limitado) });
        return;
      }
      const emCentavos = centavosDeReais(limpo);
      const teto =
        checkout.subtotalCentavos > 0 && emCentavos > checkout.subtotalCentavos
          ? checkout.subtotalCentavos
          : emCentavos;
      if (checkout.subtotalCentavos > 0 && emCentavos > checkout.subtotalCentavos) {
        toast.warning(t('pdv.desconto.acimaDoSubtotal'));
      }
      setDescontoManual({ modo: 'valor', centavos: teto });
    }),
    alternarModoDescontoManual: seLivre(() =>
      setDescontoManual((atual) =>
        atual.modo === 'valor' ? { modo: 'percentual', bp: bp(0) } : { modo: 'valor', centavos: ZERO },
      ),
    ),
    alternarDescontoAutomatico: seLivre((chave: string) =>
      setDescontosDesligados((atuais) =>
        atuais.includes(chave) ? atuais.filter((c) => c !== chave) : [...atuais, chave],
      ),
    ),
    definirTodosDescontosAutomaticos: seLivre((ligados: boolean) => {
      if (ligados) {
        setDescontosDesligados([]);
        return;
      }
      const chaves = checkout.ajustes.filter((a) => a.automatico).map((a) => a.chave);
      setDescontosDesligados((atuais) => [...new Set([...atuais, ...chaves])]);
    }),
    escolherForma: seLivre((id: string) => setForma(id)),
    async finalizar() {
      if (itens.length === 0 || gravando) return null;
      if (!origem) {
        toast.warning(t('pdv.venda.semOrigem'));
        return null;
      }
      if (checkout.totalCentavos === 0) {
        const confirmado = await confirmDialog({
          title: t('pdv.venda.zeradaTitulo'),
          message: t('pdv.venda.zeradaMensagem'),
          confirmText: t('pdv.venda.zeradaConfirmar'),
          cancelText: t('comum.cancelar'),
        });
        if (!confirmado) return null;
      }
      const deposito = depositoDaVendaV1(origem.depositoId, listaDeDepositos, depositoPadrao(listaDeDepositos));
      const venda = vendaDoPdvV2(checkout, {
        origem: { id: origem.id, nome: origem.nome },
        deposito,
        regra,
        formaId: forma,
        descontosDesligados,
        observacoes: observacao,
        criadoPor: entrada.criadoPor,
      });
      const resumo = { totalCentavos: checkout.totalCentavos, unidades, forma };
      const id = await gravar(venda);
      return id === null ? null : { id, ...resumo };
    },
  };
}
