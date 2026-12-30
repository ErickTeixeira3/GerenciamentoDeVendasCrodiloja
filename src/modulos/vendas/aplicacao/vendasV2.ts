// Casos de uso v2 da venda (F6-T02.e; D-43, D-46, D-59, D-68, D-69, D-74; M1, M2, A6; plano §4.6 e §5.7).
// - Registrar: um único lote, sem nenhuma leitura de rede, aplicado no cache na hora (fica registrado offline). O lote
//   grava a venda (versão 1, auditoria `Venda-{id}-1` com o `VendaRegistrada` e o `estoqueDelta`), a baixa em
//   `Estoques/{depositoId}`, os contribuidores (o resumo do dia…) e o uso `vendasMes` (D-59: a venda nunca é
//   bloqueada pelo limite, só contada). A confirmação do servidor volta à parte (`noServidor`).
// - Editar e cancelar: numa transação (exige conexão) que lê a venda e confere a situação e a versão; grava a venda com
//   `versao + 1`, a diferença de estoque em relação ao `estoqueAplicado` anterior, os contribuidores (com a venda
//   anterior e a nova) e a auditoria `Venda-{id}-{n}`. Os erros são os do v1: `vendas.naoEncontrada`,
//   `vendas.jaCancelada`, `vendas.canceladaNaoEdita`; versão diferente da esperada: `concorrencia.conflito`. Desde a
//   F14-T06 (AF-52, E-06), a edição recusa pelo registro de status (`recusaDaEdicao`), e o estado desconhecido, com
//   `vendas.statusDesconhecido`.
// O formato gravado fica com a porta `VendasV2` (infra). Desde a F13-T06 (AF-25), a tela manda a venda do PDV
// (`vendaDoPdvV2`) e a edição (`EdicaoDaVendaV2`), sem o formato da tela de hoje.
import type { AutoriaV2, ContadoresV2, GravacaoV2 } from '@plataforma/aplicacao/documentosV2';
import type { ContadorDeUso, Relogio } from '@plataforma/aplicacao/portas';
import type { Dados, Escritas, Transacao, UnidadeDeTrabalho } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { erroApp, falha, sucesso, type Result } from '@plataforma/dominio/erros';
import type { EventoDeDominio } from '@plataforma/dominio/eventos';
import { publicarEventos, type AssinanteDeEvento } from '@plataforma/eventos/registros';
import type { Registro } from '@plataforma/registros/registro';
import type { ProdutoParaBaixa, TipoDeProduto } from '@modulos/catalogo/publico/dominio';
import type { PoliticaDeSaidaDeLote } from '@modulos/estoque/publico/dominio';
import { aplicarDeltasDeEstoqueV2, SEM_DEPOSITO } from '@modulos/estoque/publico/aplicacao';
import {
  diferencaDeEstoqueV2,
  estoqueAplicadoDaVendaV2,
  type ContextoDeLoteDaVendaV2,
  type DeltaDeEstoqueV2,
} from '../dominio/estoqueDaVendaV2';
import type { ResultadoDaEdicaoV2 } from '../dominio/edicao/edicaoV2';
import { VENDA_CANCELADA, VENDA_EDITADA, VENDA_REGISTRADA } from '../dominio/eventos';
import { vendaEditadaDeV2, vendaRegistradaDeV2 } from '../dominio/eventosV2';
import { podeTransitar, recusaDaEdicao, type StatusDaVenda } from '../dominio/registrosDeVendas';
import type { ContextoPrecoV2, VendaV2 } from '../dominio/vendaV2';
import { aplicarContribuidoresV2, type ContribuidorDoLoteDeVendaV2 } from './contribuidoresV2';

export interface VendaRegistradaNoAparelho {
  readonly id: string;
  /** Resolve quando o servidor confirma ou recusa a venda; sem rede, fica pendente até a volta da conexão. */
  readonly noServidor: Promise<Result<void>>;
  /** A venda com este id já estava no aparelho: nada foi gravado de novo (F13-T05, AF-27). */
  readonly jaRegistrada?: true;
}

/** O cálculo da edição que a venda nova grava: as linhas, a cascata e os totais (`calcularEdicaoV2`). */
export type CalculoDaEdicaoV2 = Pick<
  ResultadoDaEdicaoV2,
  | 'itens'
  | 'ajustes'
  | 'comissoes'
  | 'subtotalCentavos'
  | 'descontoCentavos'
  | 'totalCentavos'
  | 'taxaCentavos'
  | 'comissaoCentavos'
  | 'liquidoCentavos'
>;

/**
 * O que a edição da tela envia ao `vendas.editar` (F7-T04; F13-T06, AF-25: antes, o documento no formato de hoje, em
 * reais): as escolhas da tela e o cálculo do domínio de edição, em centavos. O repositório monta a venda nova sobre a
 * gravada, lida na transação.
 */
export interface EdicaoDaVendaV2 {
  /** A versão da venda que a tela abriu (M2); `null`, sem conferir. */
  readonly versaoEsperada: number | null;
  readonly origemId: string;
  /** Vazio: fica o nome gravado. */
  readonly origemNome: string;
  /** A origem trocou: sem depósito escolhido, a venda vai para o depósito padrão da loja. */
  readonly origemAlterada: boolean;
  /** O depósito da origem escolhida; sem o campo, fica o da venda (ou o padrão, se a origem trocou). */
  readonly depositoId?: string | null;
  readonly formaPagamento: string;
  readonly observacoes: string;
  readonly descontosDesligados: readonly string[];
  /** O contexto com a regra da origem nova; sem o campo, fica o gravado (sem a regra, se a origem trocou). */
  readonly contextoPreco?: ContextoPrecoV2;
  readonly calculo: CalculoDaEdicaoV2;
}

/** A venda lida numa transação: a versão gravada, a venda e o documento como veio (a base da edição). */
export interface VendaLidaV2 {
  readonly versao: number;
  readonly venda: VendaV2;
  readonly dados: Dados;
}

/** A porta do formato gravado de `Lojas/{l}/Vendas` (o adaptador fica em `infra/repositoriosV2.ts`). */
export interface VendasV2 {
  novoId(): string;
  /** Cria a venda com os metadados, a versão 1 e a auditoria `Venda-{id}-1`. */
  criar(escritas: Escritas, id: string, venda: VendaV2, autoria: AutoriaV2): GravacaoV2;
  ler(t: Transacao, id: string): Promise<VendaLidaV2 | null>;
  /** Grava só o que mudou entre `lida` e `nova`, com `versao + 1` e a auditoria `Venda-{id}-{n}`. */
  editar(escritas: Escritas, id: string, lida: VendaLidaV2, nova: VendaV2, autoria: AutoriaV2): GravacaoV2;
}

export interface DependenciasDeVendasV2 {
  readonly unidadeDeTrabalho: UnidadeDeTrabalho;
  readonly relogio: Relogio;
  /** A conta que grava (o autor do cancelamento). */
  readonly uid: () => string;
  /** Dia de calendário (`AAAA-MM-DD`) no fuso da loja, gravado na auditoria da operação (F6-T06.b). */
  readonly diaDe: (em: Date) => string;
  readonly vendas: VendasV2;
  /** `empresa/Estoques` (o `paraAVenda.estoques` do estoque v2). */
  readonly estoques: ContadoresV2;
  /** Conta a venda em `vendasMes` (D-59), no mesmo lote; nunca bloqueia. */
  readonly contadorDeUso: ContadorDeUso;
  readonly contribuidores: Registro<ContribuidorDoLoteDeVendaV2>;
  readonly assinantes: Registro<AssinanteDeEvento>;
  /** A falha de um assinante não desfaz a venda; o app a mostra no console. */
  readonly aoFalharAssinante: (erro: unknown, assinante: string, evento: EventoDeDominio) => void;
  /**
   * Os registros montados na raiz de composição (F14-T02.b, plano §4.8). Os tipos de produto (E-11): um tipo novo
   * registrado lá muda o que a venda baixa, sem mudar o caso de uso.
   */
  readonly tipos: Registro<TipoDeProduto>;
  /** As políticas de saída de lote (E-13). */
  readonly politicas: Registro<PoliticaDeSaidaDeLote>;
  /** Política e lotes disponíveis (E-13): uma variante com controle de lote reparte a baixa sem mudar o caso de uso. */
  readonly lotes?: ContextoDeLoteDaVendaV2;
  /** Máquina de estados da venda (E-06, E-07): controla quais status consomem estoque e podem cancelar. */
  readonly status: Registro<StatusDaVenda>;
}

/** Os produtos das linhas, como estão no cache (o tipo decide a baixa); o que faltar vale como produto simples. */
export type ProdutosDaVendaV2 = ReadonlyMap<string, ProdutoParaBaixa>;

const comEstoque = (deps: DependenciasDeVendasV2, venda: VendaV2, produtos: ProdutosDaVendaV2): VendaV2 => {
  const consome = deps.status.obter(venda.status)?.consomeEstoque ?? venda.status !== 'cancelada';
  return {
    ...venda,
    estoqueAplicado: consome
      ? estoqueAplicadoDaVendaV2(
          venda.itens,
          venda.depositoId,
          produtos,
          { tipos: deps.tipos, politicas: deps.politicas },
          deps.lotes,
        )
      : [],
  };
};

/** A auditoria guarda o efeito no estoque com o sinal do incremento (D-43; invariante 2) e o dia no fuso da loja. */
const autoria = (
  acao: string,
  evento: string,
  resumo: string,
  deltas: readonly DeltaDeEstoqueV2[],
  dia: string,
): AutoriaV2 => ({
  acao,
  evento,
  resumo,
  estoqueDelta: deltas.length > 0 ? deltas : null,
  dia,
});

/**
 * Registra a venda num lote só, sem leitura de rede; o `estoqueAplicado` sai das linhas e dos `produtos`. O id é o
 * do rascunho do carrinho (AF-27; plano §4.6, passo 1), ou um novo.
 */
export function registrarVendaV2(
  deps: DependenciasDeVendasV2,
  entrada: VendaV2,
  produtos: ProdutosDaVendaV2 = new Map(),
  vendaId?: string,
): Result<VendaRegistradaNoAparelho> {
  if (!entrada.depositoId) return falha(erroApp(SEM_DEPOSITO));
  const venda = comEstoque(deps, entrada, produtos);
  const deltas = diferencaDeEstoqueV2([], venda.estoqueAplicado);
  const id = vendaId || deps.vendas.novoId();
  const evento = VENDA_REGISTRADA.criar(id, vendaRegistradaDeV2(venda));

  const lote = deps.unidadeDeTrabalho.lote();
  const gravacao = deps.vendas.criar(
    lote,
    id,
    venda,
    autoria('registrar', evento.tipo, evento.auditoriaV1.detalhes ?? '', deltas, deps.diaDe(venda.registradaEm)),
  );
  aplicarDeltasDeEstoqueV2(lote, deps.estoques, deltas, gravacao.auditoriaId);
  aplicarContribuidoresV2(
    deps.contribuidores,
    { vendaId: id, anterior: null, nova: venda, operacao: gravacao.auditoriaId },
    lote,
  );
  // O cancelamento não devolve a contagem do mês (D-59, Q-30); o mês é o da venda.
  deps.contadorDeUso.contar(lote, {
    recurso: 'vendasMes',
    quantidade: 1,
    em: venda.registradaEm,
    operacao: gravacao.auditoriaId,
  });

  const envio = lote.enviar();
  if (!envio.ok) return envio;
  publicarEventos(deps.assinantes, [evento], deps.aoFalharAssinante);
  return sucesso({ id, noServidor: envio.valor.noServidor });
}

/** O que a edição muda: a venda nova a partir da gravada (sem o estoque, que sai das linhas), ou uma falha. */
export type MudancaDaEdicaoV2 = (atual: VendaV2) => Result<VendaV2>;

interface OperacaoNaVenda {
  readonly acao: string;
  /** O evento da operação, com os dados dele, a partir da venda anterior e da nova. */
  readonly evento: (vendaId: string, anterior: VendaV2, nova: VendaV2) => EventoDeDominio;
  /** Recusa a venda que já não pode passar pela operação. */
  readonly recusar: (atual: VendaLidaV2) => string | null;
  readonly mudar: MudancaDaEdicaoV2;
}

/** A transação comum da edição e do cancelamento: lê, confere, grava a versão nova e as diferenças. */
async function operarNaVenda(
  deps: DependenciasDeVendasV2,
  vendaId: string,
  operacao: OperacaoNaVenda,
  produtos: ProdutosDaVendaV2,
  versaoEsperada: number | null,
): Promise<Result<void>> {
  let eventos: EventoDeDominio[] = [];
  const resultado = await deps.unidadeDeTrabalho.emTransacao(async (t) => {
    eventos = [];
    const lida = await deps.vendas.ler(t, vendaId);
    if (!lida) return falha(erroApp('vendas.naoEncontrada'));
    const recusa = operacao.recusar(lida);
    if (recusa) return falha(erroApp(recusa));
    if (versaoEsperada !== null && lida.versao !== versaoEsperada) {
      const detalhes = { vendaId, versaoEsperada, versaoAtual: lida.versao };
      return falha(erroApp('concorrencia.conflito', { detalhes }));
    }
    const mudada = operacao.mudar(lida.venda);
    if (!mudada.ok) return mudada;
    const nova = comEstoque(deps, mudada.valor, produtos);
    const deltas = diferencaDeEstoqueV2(lida.venda.estoqueAplicado, nova.estoqueAplicado);
    const evento = operacao.evento(vendaId, lida.venda, nova);
    const gravacao = deps.vendas.editar(
      t,
      vendaId,
      lida,
      nova,
      autoria(operacao.acao, evento.tipo, evento.auditoriaV1.detalhes ?? '', deltas, deps.diaDe(nova.registradaEm)),
    );
    aplicarDeltasDeEstoqueV2(t, deps.estoques, deltas, gravacao.auditoriaId);
    aplicarContribuidoresV2(
      deps.contribuidores,
      { vendaId, anterior: lida.venda, nova, operacao: gravacao.auditoriaId },
      t,
    );
    eventos = [evento];
    return sucesso(undefined);
  });
  if (resultado.ok) publicarEventos(deps.assinantes, eventos, deps.aoFalharAssinante);
  return resultado;
}

/**
 * Edita a venda (exige conexão). `mudar` monta a venda nova a partir da gravada; o `estoqueAplicado` é recalculado
 * das linhas, e a diferença vai para os depósitos. Com `versaoEsperada`, outra versão gravada é conflito (M2).
 */
export function editarVendaV2(
  deps: DependenciasDeVendasV2,
  vendaId: string,
  mudar: MudancaDaEdicaoV2,
  opcoes: { readonly produtos?: ProdutosDaVendaV2; readonly versaoEsperada?: number | null } = {},
): Promise<Result<void>> {
  return operarNaVenda(
    deps,
    vendaId,
    {
      acao: 'editar',
      evento: (id, anterior, nova) => VENDA_EDITADA.criar(id, vendaEditadaDeV2(anterior, nova)),
      recusar: (lida) => recusaDaEdicao(lida.venda.status, deps.status),
      mudar,
    },
    opcoes.produtos ?? new Map(),
    opcoes.versaoEsperada ?? null,
  );
}

/**
 * Cancela a venda (exige conexão; M1): só a ativa. Devolve o `estoqueAplicado` aos depósitos em que a baixa
 * aconteceu, grava `cancelamento` e tira a venda do resumo do dia (pelos contribuidores). Clique duplo ou dois
 * aparelhos: o segundo recebe `vendas.jaCancelada` e nada é estornado de novo.
 */
export function cancelarVendaV2(deps: DependenciasDeVendasV2, vendaId: string, motivo = ''): Promise<Result<void>> {
  return operarNaVenda(
    deps,
    vendaId,
    {
      acao: 'cancelar',
      evento: (id) => VENDA_CANCELADA.criar(id, {}),
      recusar: (lida) => {
        // Um status que esta versão não conhece não é "já cancelada" (F15-T05.b, AF-52): a mensagem diz o motivo.
        if (!deps.status.tem(lida.venda.status)) return 'vendas.statusDesconhecido';
        return podeTransitar(lida.venda.status, 'cancelada', deps.status) ? null : 'vendas.jaCancelada';
      },
      mudar: (atual) =>
        sucesso({
          ...atual,
          status: 'cancelada',
          cancelamento: { em: deps.relogio.agora(), porUid: deps.uid(), motivo: motivo.slice(0, 500) },
        }),
    },
    new Map(),
    null,
  );
}
