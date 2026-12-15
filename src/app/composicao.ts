// Raízes de composição (F3-T09; D-62, D-72; plano §4.2 e §4.4).
// - A do app junta os adaptadores (Firestore no app, memória nos testes) e os registros, imutáveis.
// - A da sessão é aberta para uma conta, empresa e loja e descartada na troca: a Unidade de Trabalho, o
//   armazenamento no aparelho com chaves da sessão, os repositórios dos módulos (F3-T03) e a store da sessão, com o
//   ator e as permissões efetivas, resolvidos pela porta de participações (F4-T01.a).
// - Os eventos de domínio declarados pelos módulos e os pontos de extensão que só o app (ou um módulo acima do dono)
//   registra: assinantes de eventos e contribuidores do lote de venda (F3-T10; D-63, D-69, D-73).
// Os adaptadores do navegador ficam em `composicao.firebase.ts`, para os testes não carregarem o Firebase.
import {
  criarColecoesDaSessao,
  criarSelecoesDaSessao,
  ligarColecoes,
  type AvisarFalhaDeLeitura,
  type ColecoesDaSessao,
  type SelecoesDaSessao,
} from './colecoesDaSessao';
import { acoesDosModulos, colecoesDosModulos, eventosDosModulos, MODULOS_DE_DADOS } from './modulos';
import { criarRepositoriosDoCatalogo } from '@modulos/catalogo/publico/infra';
import {
  ajustarEstoqueV1,
  definirDepositoPadraoV1,
  definirEstoqueV1,
  reporEstoqueV1,
  type AjusteDeEstoque,
  type DefinicaoDeEstoque,
  type DependenciasDoEstoque,
  type ItemDaReposicao,
} from '@modulos/estoque/publico/aplicacao';
import { criarRepositoriosDoEstoque } from '@modulos/estoque/publico/infra';
import { criarRepositoriosDeOrigens } from '@modulos/origens/publico/infra';
import { criarRascunhoDasOrigens, type StoreDoRascunhoDasOrigens } from '@modulos/origens/publico/ui';
import { criarRepositoriosDePagamentos } from '@modulos/pagamentos/publico/infra';
import { criarRepositoriosDaPrecificacao } from '@modulos/precificacao/publico/infra';
import { criarRepositoriosDePromocoes } from '@modulos/promocoes/publico/infra';
import {
  cancelarVendaV1,
  criarRegistroDeContribuidoresDoLote,
  editarVendaV1,
  registrarVendaV1,
  type ContribuidorDoLoteDeVenda,
  type DependenciasDeVendas,
  type DocumentoDaVendaV1,
} from '@modulos/vendas/publico/aplicacao';
import { criarRepositoriosDeVendas } from '@modulos/vendas/publico/infra';
import { criarCarrinhoDaSessao, type StoreDoCarrinho } from '@modulos/vendas/publico/ui';
import {
  criarArmazenamentoDaSessao,
  type ArmazenamentoDaSessao,
  type ArmazenamentoLocal,
} from '@plataforma/aplicacao/armazenamentoLocal';
import type { Autenticacao, ContaLogada } from '@plataforma/aplicacao/autenticacao';
import {
  ATOR_SEM_ACESSO,
  atorNaEmpresa,
  lojasAcessiveis,
  type FonteDeParticipacoes,
  type LojaAcessivel,
} from '@plataforma/aplicacao/participacoes';
import type { Ator } from '@plataforma/acesso/acesso';
import { sucesso, type Result } from '@plataforma/dominio/erros';
import { criarStoreDaSessao, type StoreDaSessao } from '@plataforma/ui/sessao/store';
import type { ContadorDeUso, ContextoDaSessao, GeradorDeId, Relogio } from '@plataforma/aplicacao/portas';
import type { UnidadeDeTrabalho } from '@plataforma/aplicacao/unidadeDeTrabalho';
import type { IdentidadeDoEvento } from '@plataforma/dominio/eventos';
import {
  assinantesSemEvento,
  criarRegistroDeAssinantes,
  criarRegistroDeEventos,
  type AssinanteDeEvento,
} from '@plataforma/eventos/registros';
import type { DadosDaSessao, FonteDeDados } from '@plataforma/infra/fonteDeDados';
import type { ContextoDoRepositorio } from '@plataforma/infra/repositorioBaseV1';
import { criarRepositorioDoSistema } from '@plataforma/infra/sistema/repositorio';
import { autorV1 } from '@plataforma/infra/v1';
import type { RepositorioDoSistema } from '@plataforma/aplicacao/sistema';
import { chaveDaColecao } from '@plataforma/registros/colecoes';
import { conferirModulos, type ModuloDadosDef } from '@plataforma/registros/modulo';
import { COLECAO_DO_SISTEMA, DOCUMENTO_DO_APP } from '@plataforma/modulo.dados';
import { criarRegistroDeColecoes, type DeclaracaoDeColecao } from '@plataforma/registros/colecoes';
import type { Registro } from '@plataforma/registros/registro';

export interface AdaptadoresDoApp {
  /** Recebe o registro das coleções, montado aqui. */
  readonly criarFonteDeDados: (colecoes: Registro<DeclaracaoDeColecao>) => FonteDeDados;
  readonly relogio: Relogio;
  readonly geradorDeId: GeradorDeId;
  readonly armazenamento: ArmazenamentoLocal;
  readonly contadorDeUso: ContadorDeUso;
  /** O Auth (F3-T05): a conta logada é a que grava. */
  readonly autenticacao: Autenticacao;
  /** A versão do build, gravada nas vendas e no histórico (F3-T07). */
  readonly appVersao: string;
  /** De que empresas e lojas a conta participa, e se é admin da plataforma (F4-T01.a). */
  readonly participacoes: FonteDeParticipacoes;
}

/** A empresa e a loja em que a conta entra (a conta vem à parte). */
export type EmpresaELoja = Omit<ContextoDaSessao, 'uid'>;

function criarRepositorios(ctx: ContextoDoRepositorio) {
  return {
    ...criarRepositoriosDoCatalogo(ctx),
    ...criarRepositoriosDoEstoque(ctx),
    ...criarRepositoriosDeOrigens(ctx),
    ...criarRepositoriosDaPrecificacao(ctx),
    ...criarRepositoriosDePromocoes(ctx),
    ...criarRepositoriosDePagamentos(ctx),
    ...criarRepositoriosDeVendas(ctx),
  };
}

export type Repositorios = ReturnType<typeof criarRepositorios>;

/** Casos de uso da sessão (F3-T04), sobre os repositórios e os pontos de extensão do app. */
function criarCasosDeUso(
  repositorios: Repositorios,
  unidadeDeTrabalho: UnidadeDeTrabalho,
  extensoes: RegistrosDeExtensao,
  adaptadores: Pick<AdaptadoresDoApp, 'appVersao' | 'contadorDeUso' | 'relogio'>,
) {
  const vendas: DependenciasDeVendas = {
    appVersao: adaptadores.appVersao,
    contadorDeUso: adaptadores.contadorDeUso,
    relogio: adaptadores.relogio,
    unidadeDeTrabalho,
    vendas: repositorios.vendas.base,
    produtos: repositorios.produtos.base,
    contribuidores: extensoes.contribuidoresDoLoteDeVenda,
    assinantes: extensoes.assinantesDeEventos,
    aoFalharAssinante: (erro, assinante, evento) =>
      console.error(`Assinante "${assinante}" falhou em ${evento.tipo}:`, erro),
  };
  const estoque: DependenciasDoEstoque = {
    unidadeDeTrabalho,
    produtos: repositorios.produtos.base,
    depositos: repositorios.depositos.base,
  };
  return {
    estoque: {
      definir: (definicao: DefinicaoDeEstoque) => definirEstoqueV1(estoque, definicao),
      ajustar: (ajuste: AjusteDeEstoque) => ajustarEstoqueV1(estoque, ajuste),
      repor: (itens: readonly ItemDaReposicao[], depositoId: string | null) =>
        reporEstoqueV1(estoque, itens, depositoId),
      definirDepositoPadrao: (depositoId: string, ids: readonly string[]) =>
        definirDepositoPadraoV1(estoque, depositoId, ids),
    },
    vendas: {
      registrar: (venda: DocumentoDaVendaV1) => registrarVendaV1(vendas, venda),
      cancelar: (vendaId: string) => cancelarVendaV1(vendas, vendaId),
      editar: (vendaId: string, editada: DocumentoDaVendaV1) => editarVendaV1(vendas, vendaId, editada),
    },
  };
}

export type CasosDeUso = ReturnType<typeof criarCasosDeUso>;

export interface ComposicaoDaSessao {
  readonly contexto: ContextoDaSessao;
  readonly dados: DadosDaSessao;
  readonly unidadeDeTrabalho: UnidadeDeTrabalho;
  readonly armazenamento: ArmazenamentoDaSessao;
  readonly relogio: Relogio;
  readonly geradorDeId: GeradorDeId;
  readonly contadorDeUso: ContadorDeUso;
  readonly repositorios: Repositorios;
  readonly casosDeUso: CasosDeUso;
  /** Conta, contexto e ator (F4-T01.a). */
  readonly sessao: StoreDaSessao;
  /** Uma store por coleção (F4-T01.c), alimentada depois de `ligarColecoes`. */
  readonly colecoes: ColecoesDaSessao;
  /** O rascunho do carrinho do PDV, guardado no aparelho por conta, empresa e loja (F4-T01.d, D-24). */
  readonly carrinho: StoreDoCarrinho;
  /** A origem atual e o depósito da tela de estoque, validados contra as listas (F4-T01.b, M15). */
  readonly selecoes: SelecoesDaSessao;
  /** Rascunhos de formulários que duram a sessão: o do modal de origens (F5-T07, ORIG-06). */
  readonly rascunhos: { readonly origens: StoreDoRascunhoDasOrigens };
  /** Abre um listener por coleção para as stores; devolve o cancelamento (F4-T01.c, M8). */
  ligarColecoes(avisar: AvisarFalhaDeLeitura): () => void;
}

/** Pontos de extensão abertos ao app (D-73): recebem as entradas antes de congelar. */
export interface RegistrosDeExtensao {
  readonly assinantesDeEventos: Registro<AssinanteDeEvento>;
  readonly contribuidoresDoLoteDeVenda: Registro<ContribuidorDoLoteDeVenda>;
}

export interface ComposicaoDoApp {
  readonly colecoes: Registro<DeclaracaoDeColecao>;
  readonly eventos: Registro<IdentidadeDoEvento>;
  readonly extensoes: RegistrosDeExtensao;
  readonly adaptadores: AdaptadoresDoApp;
  /** A configuração global, `Sistema/app` (D-44): o VersionGate a lê antes da escolha da loja (F4-T06.a). */
  readonly sistema: RepositorioDoSistema;
  /** As lojas em que a conta pode entrar (F4-T06.a; plano §4.6). Erros: os da fonte de participações. */
  lojasDaConta(conta: ContaLogada): Promise<Result<readonly LojaAcessivel[]>>;
  /** Abre a sessão com o ator dado (sem ator: sem acesso, como nos testes de integração). */
  abrirSessao(conta: ContaLogada, onde: EmpresaELoja, ator?: Ator): ComposicaoDaSessao;
  /**
   * Resolve as participações da conta e abre a sessão com o ator na empresa. Não recusa quem não participa: hoje
   * essa conta entra e as regras negam a leitura (DADOS-09); o `EmpresaLojaGate` (F4-T06) mostra "sem acesso".
   */
  entrarNaLoja(conta: ContaLogada, onde: EmpresaELoja): Promise<Result<ComposicaoDaSessao>>;
}

/** Monta os registros de extensão; o app não registra nada ainda (a 1ª entrada real é o resumo diário, F6-T10). */
function criarExtensoes(
  eventos: Registro<IdentidadeDoEvento>,
  registrar: (registros: RegistrosDeExtensao) => void,
): RegistrosDeExtensao {
  const extensoes: RegistrosDeExtensao = {
    assinantesDeEventos: criarRegistroDeAssinantes(),
    contribuidoresDoLoteDeVenda: criarRegistroDeContribuidoresDoLote(),
  };
  registrar(extensoes);
  const semEvento = assinantesSemEvento(extensoes.assinantesDeEventos, eventos);
  if (semEvento.length > 0) throw new Error(`Assinantes de eventos que não existem: ${semEvento.join('; ')}`);
  extensoes.assinantesDeEventos.congelar();
  extensoes.contribuidoresDoLoteDeVenda.congelar();
  return extensoes;
}

export function criarComposicaoDoApp(
  adaptadores: AdaptadoresDoApp,
  registrarExtensoes: (registros: RegistrosDeExtensao) => void = () => undefined,
  /** Os módulos de dados ativos; o teste de extensibilidade acrescenta um (F4-T08.d, DoD-27). */
  modulos: readonly ModuloDadosDef[] = MODULOS_DE_DADOS,
): ComposicaoDoApp {
  const problemas = conferirModulos(modulos);
  if (problemas.length > 0) throw new Error(`Módulos com problema: ${problemas.join('; ')}`);
  const colecoes = criarRegistroDeColecoes(colecoesDosModulos(modulos));
  const eventos = criarRegistroDeEventos(eventosDosModulos(modulos)).congelar();
  const acoes = acoesDosModulos(modulos);
  const extensoes = criarExtensoes(eventos, registrarExtensoes);
  const fonteDeDados = adaptadores.criarFonteDeDados(colecoes);
  const abrirSessao = (conta: ContaLogada, onde: EmpresaELoja, ator: Ator = ATOR_SEM_ACESSO): ComposicaoDaSessao => {
    const contexto: ContextoDaSessao = { uid: conta.uid, empresaId: onde.empresaId, lojaId: onde.lojaId };
    const dados = fonteDeDados.abrirSessao(contexto);
    const repositorios = criarRepositorios({
      leitor: dados.leitor,
      unidadeDeTrabalho: dados.unidadeDeTrabalho,
      geradorDeId: adaptadores.geradorDeId,
      relogio: adaptadores.relogio,
      autor: () => autorV1(adaptadores.autenticacao.contaAtual()),
      appVersao: adaptadores.appVersao,
    });
    const colecoes = criarColecoesDaSessao();
    const armazenamento = criarArmazenamentoDaSessao(adaptadores.armazenamento, contexto);
    return {
      repositorios,
      casosDeUso: criarCasosDeUso(repositorios, dados.unidadeDeTrabalho, extensoes, adaptadores),
      contexto,
      dados,
      unidadeDeTrabalho: dados.unidadeDeTrabalho,
      armazenamento,
      relogio: adaptadores.relogio,
      geradorDeId: adaptadores.geradorDeId,
      contadorDeUso: adaptadores.contadorDeUso,
      sessao: criarStoreDaSessao(conta, contexto, ator, acoes),
      colecoes,
      carrinho: criarCarrinhoDaSessao(armazenamento),
      selecoes: criarSelecoesDaSessao(adaptadores.armazenamento, contexto, armazenamento, colecoes),
      rascunhos: { origens: criarRascunhoDasOrigens() },
      ligarColecoes: (avisar) => ligarColecoes(colecoes, repositorios, avisar),
    };
  };
  return {
    colecoes,
    eventos,
    extensoes,
    adaptadores,
    abrirSessao,
    sistema: criarRepositorioDoSistema(
      fonteDeDados.leitorGlobal(),
      chaveDaColecao(COLECAO_DO_SISTEMA),
      DOCUMENTO_DO_APP,
    ),
    async lojasDaConta(conta) {
      const participacoes = await adaptadores.participacoes.daConta(conta.uid);
      return participacoes.ok ? sucesso(lojasAcessiveis(participacoes.valor)) : participacoes;
    },
    async entrarNaLoja(conta, onde) {
      const participacoes = await adaptadores.participacoes.daConta(conta.uid);
      if (!participacoes.ok) return participacoes;
      return sucesso(abrirSessao(conta, onde, atorNaEmpresa(participacoes.valor, onde.empresaId)));
    },
  };
}
