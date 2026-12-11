// O estado e as ações da venda no PDV (F5-T03.b2; antes o corpo do `PDVView.jsx`; PDVVEN-01 a PDVVEN-29; M6, M10).
// O carrinho é o rascunho da sessão (D-24); os cálculos são os do `checkout@1` no domínio; a gravação é a do
// `useFinalizarVenda`, com o carrinho travado enquanto grava (M10). As listas chegam no formato das telas antigas (D-82).
import { useEffect, useEffectEvent, useMemo, useRef } from 'react';

import { depositoPadraoV1 } from '@modulos/estoque/publico/dominio';
import { configDePagamentosDeLegado } from '@modulos/pagamentos/publico/dominio';
import {
  itemPrecificavelDeProdutoV1,
  regraDeLegado,
  resolverRegraAtiva,
  type RegraDePreco,
} from '@modulos/precificacao/publico/dominio';
import { promocaoDeLegado } from '@modulos/promocoes/publico/dominio';
import type { Centavos } from '@plataforma/dominio/dinheiro';
import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import type { ListaDeTelaV1, ObjetoDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import {
  adicionarAoCarrinho,
  alterarQuantidade as alterarQuantidadeNoCarrinho,
  quantidadeDeItens,
  reprecificarCarrinho,
  type ItemDoCarrinho,
} from '../../dominio/checkout/carrinho';
import { sincronizarComAutomatico, type CampoDeDesconto } from '../../dominio/checkout/campoDeDesconto';
import { calcularCheckoutV1, depositoDaVendaV1, type ResultadoDoCheckoutV1 } from '../../dominio/checkout/checkoutV1';
import { produtoDoCarrinhoDeLegado, vendaDoPdvV1 } from '../../dominio/checkout/vendaDoPdvV1';
import type { StoreDoCarrinho } from '../carrinho';
import { useParteDoCarrinho } from '../useCarrinho';
import { useFinalizarVenda, type RegistrarVenda } from './useFinalizarVenda';

/** A origem do topo, lida da lista da sessão (D-82). */
export interface OrigemDoPdv {
  readonly id: string;
  readonly nome: string;
  readonly depositoId: string | null;
}

// As origens e os depósitos lidos da lista como o modal de origens os lê (`origens/ui/listas.ts`); aqui, para a tela
// não puxar a interface de origens para o bloco dela.
const texto = (valor: unknown): string => (typeof valor === 'string' ? valor : '');
const origensDaLista = (lista: ListaDeTelaV1): OrigemDoPdv[] =>
  lista.map((o) => ({ id: o.id, nome: texto(o['nome']), depositoId: texto(o['depositoId']) || null }));
const depositosDaLista = (lista: ListaDeTelaV1) =>
  lista.map((d) => ({ id: d.id, nome: texto(d['nome']), padrao: Boolean(d['padrao']) }));

export interface EntradaDaVendaDoPdv {
  readonly produtos: ListaDeTelaV1;
  readonly origens: ListaDeTelaV1;
  readonly depositos: ListaDeTelaV1;
  readonly regras: ListaDeTelaV1;
  readonly promocoes: ListaDeTelaV1;
  readonly formas: Readonly<Record<string, unknown>>;
  readonly origemAtualId: string;
  readonly carrinho: StoreDoCarrinho;
  readonly registrar: RegistrarVenda;
  /** O e-mail de quem vende, gravado em `criadoPor`. */
  readonly criadoPor: string;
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
  readonly checkout: ResultadoDoCheckoutV1;
  readonly pagamentos: ReturnType<typeof configDePagamentosDeLegado>;
  readonly campo: CampoDeDesconto;
  readonly forma: string;
  readonly regra: RegraDePreco | null;
  /** A origem do topo; sem nenhuma escolhida, a 1ª da lista (como hoje). */
  readonly origem: OrigemDoPdv | undefined;
  /** O nome do depósito ligado à origem, quando ele existe. */
  readonly depositoDaOrigem: string | null;
  readonly gravando: boolean;
  adicionar(produto: ObjetoDeTelaV1): void;
  alterarQuantidade(produtoId: string, delta: number): void;
  limpar(): void;
  mudarCampo(mudar: (campo: CampoDeDesconto) => CampoDeDesconto): void;
  escolherForma(forma: string): void;
  /** Grava a venda; devolve o resumo, ou `null` se não gravou (o aviso já foi mostrado). */
  finalizar(): Promise<VendaRegistrada | null>;
}

export function useVendaDoPdv(entrada: EntradaDaVendaDoPdv): VendaDoPdv {
  const { produtos, origens, depositos, regras, promocoes, formas, origemAtualId, carrinho, registrar } = entrada;

  // A origem do topo, o depósito dela, o depósito padrão e a regra de preço ativa (a primeira, M4).
  const listaDeOrigens = useMemo(() => origensDaLista(origens), [origens]);
  const origem = listaDeOrigens.find((o) => o.id === origemAtualId) ?? listaDeOrigens[0];
  const listaDeDepositos = useMemo(() => depositosDaLista(depositos), [depositos]);
  const depositoDaOrigem = origem?.depositoId
    ? (listaDeDepositos.find((d) => d.id === origem.depositoId)?.nome ?? null)
    : null;
  const origemId = origem?.id ?? null;
  const regra = useMemo(() => resolverRegraAtiva(regras.map(regraDeLegado), origemId), [regras, origemId]);

  const [itens, setItens] = useParteDoCarrinho(carrinho, 'itens');
  const [forma, setForma] = useParteDoCarrinho(carrinho, 'formaDePagamento');
  const [observacao, setObservacao] = useParteDoCarrinho(carrinho, 'observacao');
  const [campo, setCampo] = useParteDoCarrinho(carrinho, 'campo');
  const { finalizar: gravar, gravando } = useFinalizarVenda(carrinho, registrar);

  // checkout@1: promoções, desconto da forma, automático, desconto do campo, total, comissão, taxa e natureza.
  const pagamentos = useMemo(() => configDePagamentosDeLegado(formas), [formas]);
  const promocoesDoDominio = useMemo(() => promocoes.map(promocaoDeLegado), [promocoes]);
  const checkout = useMemo(
    () =>
      calcularCheckoutV1(itens, { origemId, regra, promocoes: promocoesDoDominio, pagamentos, formaId: forma }, campo),
    [itens, origemId, regra, promocoesDoDominio, pagamentos, forma, campo],
  );
  const automatico = checkout.automaticoCentavos;

  // Enquanto ninguém mexe, o campo acompanha o automático, inclusive ao trocar a forma de pagamento (M6).
  const formaAnterior = useRef(forma);
  useEffect(() => {
    const formaMudou = formaAnterior.current !== forma;
    formaAnterior.current = forma;
    setCampo((atual) => sincronizarComAutomatico(atual, { carrinhoVazio: itens.length === 0, automatico, formaMudou }));
  }, [automatico, itens.length, forma, setCampo]);

  // Recalcula os preços quando a regra muda e, uma vez, quando os produtos chegam (carrinho restaurado, F4-T01.d).
  // Os itens e os produtos são lidos na hora do efeito, sem dispará-lo (useEffectEvent).
  const produtosCarregados = produtos.length > 0;
  const reprecificar = useEffectEvent(() => {
    if (itens.length === 0) return;
    const atuais = new Map(produtos.map((p) => [p.id, itemPrecificavelDeProdutoV1(p)]));
    setItens((anteriores) => reprecificarCarrinho(anteriores, atuais, regra));
  });
  useEffect(() => reprecificar(), [regra, produtosCarregados]);

  const quantidades = useMemo(() => new Map(itens.map((i) => [i.produtoId, i.quantidade])), [itens]);
  const unidades = quantidadeDeItens(itens);

  // M10: enquanto a venda é gravada, nada no carrinho muda.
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
    campo,
    forma,
    regra,
    origem,
    depositoDaOrigem,
    gravando,
    adicionar: seLivre((produto: ObjetoDeTelaV1) =>
      setItens((anteriores) => adicionarAoCarrinho(anteriores, produtoDoCarrinhoDeLegado(produto), regra)),
    ),
    alterarQuantidade: seLivre((produtoId: string, delta: number) =>
      setItens((anteriores) => alterarQuantidadeNoCarrinho(anteriores, produtoId, delta)),
    ),
    // O campo de desconto volta a zero pelo efeito de sincronização, com o carrinho vazio.
    limpar: seLivre(() => {
      setItens([]);
      setObservacao('');
    }),
    mudarCampo: seLivre((mudar: (campo: CampoDeDesconto) => CampoDeDesconto) => setCampo(mudar)),
    escolherForma: seLivre((id: string) => setForma(id)),
    async finalizar() {
      if (itens.length === 0 || gravando) return null;
      if (!origem) {
        toast.warning(t('pdv.venda.semOrigem'));
        return null;
      }
      // O documento da venda no formato de hoje, com a auditoria do desconto.
      const deposito = depositoDaVendaV1(origem.depositoId, listaDeDepositos, depositoPadraoV1(listaDeDepositos));
      const venda = vendaDoPdvV1(itens, campo, checkout, {
        origem: { id: origem.id, nome: origem.nome },
        deposito,
        regra,
        formaId: forma,
        observacoes: observacao,
        criadoPor: entrada.criadoPor,
      });
      const resumo = { totalCentavos: checkout.totalCentavos, unidades, forma };
      const id = await gravar(venda);
      return id === null ? null : { id, ...resumo };
    },
  };
}
