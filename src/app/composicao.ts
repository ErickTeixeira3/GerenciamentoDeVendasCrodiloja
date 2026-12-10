// Raízes de composição (F3-T09; D-62, D-72; plano §4.2 e §4.4).
// - A do app junta os adaptadores (Firestore no app, memória nos testes) e os registros, imutáveis.
// - A da sessão é aberta para uma conta, empresa e loja e descartada na troca: a Unidade de Trabalho, o
//   armazenamento no aparelho com chaves da sessão e os repositórios dos módulos (F3-T03).
// - Os eventos de domínio declarados pelos módulos e os pontos de extensão que só o app (ou um módulo acima do dono)
//   registra: assinantes de eventos e contribuidores do lote de venda (F3-T10; D-63, D-69, D-73).
// Os adaptadores do navegador ficam em `composicao.firebase.ts`, para os testes não carregarem o Firebase.
import { COLECOES_DECLARADAS, EVENTOS_DECLARADOS } from './modulos';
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
import {
  criarArmazenamentoDaSessao,
  type ArmazenamentoDaSessao,
  type ArmazenamentoLocal,
} from '@plataforma/aplicacao/armazenamentoLocal';
import type { Autenticacao } from '@plataforma/aplicacao/autenticacao';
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
import { autorV1 } from '@plataforma/infra/v1';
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
}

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
  appVersao: string,
) {
  const vendas: DependenciasDeVendas = {
    appVersao,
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
  abrirSessao(contexto: ContextoDaSessao): ComposicaoDaSessao;
}

/** O registro das coleções declaradas pelos módulos ativos, montado uma vez. */
export const criarColecoesDoApp = (): Registro<DeclaracaoDeColecao> => criarRegistroDeColecoes(COLECOES_DECLARADAS);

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
): ComposicaoDoApp {
  const colecoes = criarColecoesDoApp();
  const eventos = criarRegistroDeEventos(EVENTOS_DECLARADOS).congelar();
  const extensoes = criarExtensoes(eventos, registrarExtensoes);
  const fonteDeDados = adaptadores.criarFonteDeDados(colecoes);
  return {
    colecoes,
    eventos,
    extensoes,
    adaptadores,
    abrirSessao(contexto) {
      const dados = fonteDeDados.abrirSessao(contexto);
      const repositorios = criarRepositorios({
        leitor: dados.leitor,
        unidadeDeTrabalho: dados.unidadeDeTrabalho,
        geradorDeId: adaptadores.geradorDeId,
        relogio: adaptadores.relogio,
        autor: () => autorV1(adaptadores.autenticacao.contaAtual()),
        appVersao: adaptadores.appVersao,
      });
      return {
        repositorios,
        casosDeUso: criarCasosDeUso(repositorios, dados.unidadeDeTrabalho, extensoes, adaptadores.appVersao),
        contexto,
        dados,
        unidadeDeTrabalho: dados.unidadeDeTrabalho,
        armazenamento: criarArmazenamentoDaSessao(adaptadores.armazenamento, contexto),
        relogio: adaptadores.relogio,
        geradorDeId: adaptadores.geradorDeId,
        contadorDeUso: adaptadores.contadorDeUso,
      };
    },
  };
}
