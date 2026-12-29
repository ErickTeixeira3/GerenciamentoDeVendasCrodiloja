// Raízes de composição v2 (F3-T09, F6-T02.f; D-59, D-62, D-68, D-72, D-73, D-83, D-84):
// - A do app junta os adaptadores (Firestore no app, memória nos testes), a fonte de participações v2 e os registros.
// - A da sessão é aberta para uma conta, empresa e loja e descartada na troca: Unidade de Trabalho, armazenamento local
//   com chaves da sessão, limites, contador de uso, repositórios e casos de uso v2, e a store da sessão com ator,
//   recursos do plano e avisos de situação (D-83).
// A entrada numa loja (lojas da conta, acesso da plataforma, situação e fuso) fica em `entradaNaLoja.ts` (F12-T06).
import {
  criarColecoesDaSessao,
  criarSelecoesDaSessao,
  ligarColecoes,
  type AvisarFalhaDeLeitura,
} from './colecoesDaSessao';
import {
  acoesDosModulos,
  colecoesDosModulos,
  eventosDosModulos,
  inicializadoresDosModulos,
  MODULOS_DE_DADOS,
} from './modulos';
import { criarServicosDaSessaoF8, criarServicosGlobaisF8 } from './composicaoF8';
import { FORMATOS_DAS_COLECOES } from './formatosDasColecoes';
import type { AlertasDaSessao, ContextoDosAlertas, FontesDeAlerta } from './alertasDaSessao';
import { criarEntradaNaLoja, FUSO_PADRAO, type EmpresaELoja, type OpcoesDaSessao } from './entradaNaLoja';
import { congelarRegistrosDoDominio, criarRegistrosDoDominio, type RegistrosDoDominio } from './registrosDoDominio';
import { ouvirUsoDoPlano } from './usoDoPlano';
import { CATEGORIAS, COLECOES, CUSTOS_DOS_PRODUTOS, PRODUTOS } from '@modulos/catalogo/colecoes';
import { criarRepositoriosDoCatalogoV2 } from '@modulos/catalogo/publico/infra';
import { DEPOSITOS } from '@modulos/estoque/colecoes';
import { criarParticipantesDaExclusaoDoDeposito } from '@modulos/estoque/publico/aplicacao';
import { criarRepositoriosDoEstoqueV2 } from '@modulos/estoque/publico/infra';
import { criarRepositoriosDeOrigensV2 } from '@modulos/origens/publico/infra';
import { criarRascunhoDasOrigens } from '@modulos/origens/publico/ui';
import { FORMAS_DE_PAGAMENTO } from '@modulos/pagamentos/colecoes';
import { criarRepositoriosDePagamentosV2 } from '@modulos/pagamentos/publico/infra';
import { REGRAS_DE_PRECO } from '@modulos/precificacao/colecoes';
import { criarRepositoriosDaPrecificacaoV2 } from '@modulos/precificacao/publico/infra';
import { PROMOCOES } from '@modulos/promocoes/colecoes';
import { criarRepositoriosDePromocoesV2 } from '@modulos/promocoes/publico/infra';
import { RESUMOS, SCHEMA_VERSAO_DO_RESUMO } from '@modulos/relatorios/colecoes';
import { criarContribuidorDoResumo, criarServicosDeRelatorios } from '@modulos/relatorios/publico/aplicacao';
import { criarRepositorioDeResumosV2 } from '@modulos/relatorios/publico/infra';
import {
  criarRegistroDeContribuidoresDoLoteV2,
  type ContribuidorDoLoteDeVendaV2,
} from '@modulos/vendas/publico/aplicacao';
import { criarRepositoriosDeVendasV2 } from '@modulos/vendas/publico/infra';
import {
  criarCarrinhoDaSessao,
  criarStoreDeVendasPendentes,
  reconciliarVendasPendentes,
} from '@modulos/vendas/publico/ui';
import type { AcaoDef, Ator } from '@plataforma/acesso/acesso';
import { criarFontesDeAlerta } from '@plataforma/alertas/alertas';
import { criarArmazenamentoDaSessao, type ArmazenamentoLocal } from '@plataforma/aplicacao/armazenamentoLocal';
import type { CacheDoAparelho } from '@plataforma/aplicacao/aparelho';
import type { Autenticacao, ContaLogada } from '@plataforma/aplicacao/autenticacao';
import { ATOR_SEM_ACESSO, podeNaLoja, type FonteDeParticipacoes } from '@plataforma/aplicacao/participacoes';
import type { ContadorDeUso, ContextoDaSessao, GeradorDeId, Relogio } from '@plataforma/aplicacao/portas';
import { PLANO_INTERNO } from '@plataforma/assinatura/assinatura';
import { diaNoFuso } from '@plataforma/dominio/datas';
import type { ErroApp } from '@plataforma/dominio/erros';
import type { IdentidadeDoEvento } from '@plataforma/dominio/eventos';
import {
  assinantesSemEvento,
  criarRegistroDeAssinantes,
  criarRegistroDeEventos,
  type AssinanteDeEvento,
} from '@plataforma/eventos/registros';
import { criarContadorDeUsoV2 } from '@plataforma/infra/contadorDeUso';
import type { FonteDeDados } from '@plataforma/infra/fonteDeDados';
import {
  criarConferenciaDeLeitura,
  conferirFonteDeDados,
  destinoNosErrosDoApp,
} from '@plataforma/infra/leituraConferida';
import { criarLimitesV2 } from '@plataforma/infra/limites';
import { criarParticipacoesV2 } from '@plataforma/infra/participacoes/v2';
import { criarContadoresV2 } from '@plataforma/infra/repositorioBaseV2';
import type { ContextoDoRepositorioV2 } from '@plataforma/infra/repositorioDeTelaV2';
import { criarRepositorioDoSistema } from '@plataforma/infra/sistema/repositorio';
import {
  COLECAO_DE_AUDITORIA,
  COLECAO_DE_EMPRESAS,
  COLECAO_DE_LOJAS,
  COLECAO_DE_MEMBROS,
  COLECAO_DO_SISTEMA,
  COLECAO_DOS_ALERTAS,
  COLECAO_DO_USO_ATUAL,
  COLECAO_DO_USO_DO_MES,
  DOCUMENTO_DO_APP,
} from '@plataforma/modulo.dados';
import { chaveDaColecao, criarRegistroDeColecoes, type DeclaracaoDeColecao } from '@plataforma/registros/colecoes';
import { conferirModulos, type ModuloDadosDef } from '@plataforma/registros/modulo';
import type { Registro } from '@plataforma/registros/registro';
import { criarStoreDaSessao, temRecursoNaSessao } from '@plataforma/ui/sessao/store';

export interface AdaptadoresDoApp {
  readonly criarFonteDeDados: (colecoes: Registro<DeclaracaoDeColecao>) => FonteDeDados;
  readonly relogio: Relogio;
  readonly geradorDeId: GeradorDeId;
  readonly armazenamento: ArmazenamentoLocal;
  /** Opcional: quando ausente, cada sessão cria o `criarContadorDeUsoV2` no fuso da loja. */
  readonly contadorDeUso?: ContadorDeUso;
  readonly autenticacao: Autenticacao;
  readonly appVersao: string;
  /** Opcional: quando ausente, usa `criarParticipacoesV2` sobre a fonte de dados. */
  readonly participacoes?: FonteDeParticipacoes;
  /** Os envios do aparelho (F11-T03); sem ele, as vendas pendentes herdadas não são conferidas. */
  readonly aparelho?: Pick<CacheDoAparelho, 'esperarEnvios'>;
}

export type { EmpresaELoja, OpcoesDaSessao };

/**
 * Pontos de extensão abertos ao app (D-73): recebem as entradas antes de congelar. Desde a F14-T02.b, também os
 * registros do domínio (`registrosDoDominio.ts`), que a sessão passa à venda, aos repositórios e às telas.
 */
export interface RegistrosDeExtensao extends RegistrosDoDominio {
  readonly assinantesDeEventos: Registro<AssinanteDeEvento>;
  readonly contribuidoresDoLoteDeVenda: Registro<ContribuidorDoLoteDeVendaV2>;
  /** As fontes de alerta (D-61, F14-T02.c): a faixa de avisos do shell as roda quando `Configuracoes/alertas` as liga. */
  readonly fontesDeAlerta: FontesDeAlerta;
}

const EMPRESAS = chaveDaColecao(COLECAO_DE_EMPRESAS);
const LOJAS = chaveDaColecao(COLECAO_DE_LOJAS);
const MEMBROS = chaveDaColecao(COLECAO_DE_MEMBROS);
const AUDITORIA = chaveDaColecao(COLECAO_DE_AUDITORIA);
const USO_ATUAL = chaveDaColecao(COLECAO_DO_USO_ATUAL);
const USO_DO_MES = chaveDaColecao(COLECAO_DO_USO_DO_MES);
const ALERTAS = chaveDaColecao(COLECAO_DOS_ALERTAS);

function criarExtensoes(
  eventos: Registro<IdentidadeDoEvento>,
  acoes: Registro<AcaoDef>,
  registrar: (registros: RegistrosDeExtensao) => void,
): RegistrosDeExtensao {
  const dominio = criarRegistrosDoDominio();
  const extensoes: RegistrosDeExtensao = {
    ...dominio,
    assinantesDeEventos: criarRegistroDeAssinantes(),
    contribuidoresDoLoteDeVenda: criarRegistroDeContribuidoresDoLoteV2(),
    fontesDeAlerta: criarFontesDeAlerta<ContextoDosAlertas>(),
  };
  registrar(extensoes);
  const semEvento = assinantesSemEvento(extensoes.assinantesDeEventos, eventos);
  if (semEvento.length > 0) throw new Error(`Assinantes de eventos que não existem: ${semEvento.join('; ')}`);
  congelarRegistrosDoDominio(dominio, acoes);
  extensoes.assinantesDeEventos.congelar();
  extensoes.contribuidoresDoLoteDeVenda.congelar();
  extensoes.fontesDeAlerta.congelar();
  return extensoes;
}

export function criarComposicaoDoApp(
  adaptadores: AdaptadoresDoApp,
  registrarExtensoes: (registros: RegistrosDeExtensao) => void = () => undefined,
  /** Os módulos de dados ativos; o teste de extensibilidade acrescenta um (F4-T08.d, DoD-27). */
  modulos: readonly ModuloDadosDef[] = MODULOS_DE_DADOS,
) {
  const problemas = conferirModulos(modulos);
  if (problemas.length > 0) throw new Error(`Módulos com problema: ${problemas.join('; ')}`);
  const declaracoes = colecoesDosModulos(modulos);
  const colecoes = criarRegistroDeColecoes(declaracoes);
  const inicializadores = inicializadoresDosModulos(modulos);
  const eventos = criarRegistroDeEventos(eventosDosModulos(modulos)).congelar();
  const acoes = acoesDosModulos(modulos);
  const extensoes = criarExtensoes(eventos, acoes, registrarExtensoes);
  const registrosDoDominio: RegistrosDoDominio = extensoes;
  // Toda leitura passa pelo formato da coleção (F14-T01, D-100); o que estiver fora dele vai para o `ErrosApp`.
  const conferencia = criarConferenciaDeLeitura(FORMATOS_DAS_COLECOES);
  const fonteDeDados = conferirFonteDeDados(adaptadores.criarFonteDeDados(colecoes), conferencia);
  const servicosF8 = criarServicosGlobaisF8({
    fonteDeDados,
    autenticacao: adaptadores.autenticacao,
    relogio: adaptadores.relogio,
    geradorDeId: adaptadores.geradorDeId,
    armazenamento: adaptadores.armazenamento,
    appVersao: adaptadores.appVersao,
    inicializadores,
  });
  conferencia.ligar(destinoNosErrosDoApp(servicosF8.errosApp));
  const participacoes =
    adaptadores.participacoes ??
    criarParticipacoesV2(fonteDeDados.leitorDeParticipacoes({ membros: MEMBROS, empresas: EMPRESAS }), () =>
      adaptadores.autenticacao.ehAdminPlataforma(),
    );
  const comRelatorios = modulos.some((m) => m.id === 'relatorios');
  const leitorGlobal = fonteDeDados.leitorGlobal();

  const abrirSessao = (
    conta: ContaLogada,
    onde: EmpresaELoja,
    ator: Ator = ATOR_SEM_ACESSO,
    opcoes: OpcoesDaSessao = {},
  ) => {
    const contexto: ContextoDaSessao = { uid: conta.uid, empresaId: onde.empresaId, lojaId: onde.lojaId };
    const dados = opcoes.dados ?? fonteDeDados.abrirSessao(contexto);
    const fusoHorario = opcoes.fusoHorario ?? FUSO_PADRAO;
    const assinatura = opcoes.assinatura ?? { limites: PLANO_INTERNO.limites, recursos: PLANO_INTERNO.recursos };
    const contadorDeUso =
      adaptadores.contadorDeUso ??
      criarContadorDeUsoV2({
        usoAtual: criarContadoresV2(USO_ATUAL),
        usoDoMes: criarContadoresV2(USO_DO_MES),
        fusoHorario,
      });
    const limites = criarLimitesV2({
      leitor: dados.leitor,
      usoAtual: USO_ATUAL,
      assinatura: () => assinatura,
    });
    const uid = () => adaptadores.autenticacao.contaAtual()?.uid ?? conta.uid;
    const armazenamento = criarArmazenamentoDaSessao(adaptadores.armazenamento, contexto);
    const ctxV2: ContextoDoRepositorioV2 = {
      leitor: dados.leitor,
      unidadeDeTrabalho: dados.unidadeDeTrabalho,
      geradorDeId: adaptadores.geradorDeId,
      relogio: adaptadores.relogio,
      uid,
      appVersao: adaptadores.appVersao,
      auditoria: AUDITORIA,
      empresaId: onde.empresaId,
      lojaId: onde.lojaId,
      contadorDeUso,
      limites,
      armazenamento,
      errosApp: servicosF8.errosApp,
    };

    const veCusto = podeNaLoja(ator, 'custo.ver', onde.lojaId, acoes);
    const participantesDaExclusao = criarParticipantesDaExclusaoDoDeposito();
    const estoque = criarRepositoriosDoEstoqueV2(ctxV2, { participantesDaExclusao });
    const catalogo = criarRepositoriosDoCatalogoV2(ctxV2, { estoque: estoque.paraOCatalogo, veCusto });
    const { paraOEstoque: origensParaOEstoque, ...origens } = criarRepositoriosDeOrigensV2(ctxV2);
    participantesDaExclusao.registrar('origens', origensParaOEstoque).congelar();
    const precificacao = criarRepositoriosDaPrecificacaoV2(ctxV2);
    const promocoes = criarRepositoriosDePromocoesV2(ctxV2);
    const pagamentos = criarRepositoriosDePagamentosV2(ctxV2, extensoes.formasDePagamento);

    const contribuidores = criarRegistroDeContribuidoresDoLoteV2();
    for (const [chave, c] of extensoes.contribuidoresDoLoteDeVenda.entradas()) contribuidores.registrar(chave, c);
    if (comRelatorios && !contribuidores.entradas().some(([k]) => k === 'relatorios.resumoDoDia')) {
      contribuidores.registrar(
        'relatorios.resumoDoDia',
        criarContribuidorDoResumo({
          resumos: criarContadoresV2(RESUMOS, SCHEMA_VERSAO_DO_RESUMO),
          fusoHorario,
        }),
      );
    }
    contribuidores.congelar();

    const vendas = criarRepositoriosDeVendasV2(ctxV2, {
      estoque: estoque.paraAVenda,
      colecoes: {
        categorias: CATEGORIAS,
        colecoes: COLECOES,
        produtos: PRODUTOS,
        custosDosProdutos: CUSTOS_DOS_PRODUTOS,
        depositos: DEPOSITOS,
        regras: REGRAS_DE_PRECO,
        promocoes: PROMOCOES,
        formas: FORMAS_DE_PAGAMENTO,
      },
      autorNome: () => (adaptadores.autenticacao.contaAtual() ?? conta).email || 'sistema',
      fusoHorario,
      veCusto,
      contribuidores,
      tipos: extensoes.tiposDeProduto,
      politicas: extensoes.politicasDeLote,
      status: extensoes.statusDaVenda,
      assinantes: extensoes.assinantesDeEventos,
      aoFalharAssinante: (erro, assinante, evento) =>
        console.error(`Assinante "${assinante}" falhou em ${evento.tipo}:`, erro),
    });

    const relatorios = comRelatorios
      ? criarServicosDeRelatorios({
          resumos: criarRepositorioDeResumosV2(dados.leitor, armazenamento),
          vendas: vendas.consultaPaginada,
          relogio: adaptadores.relogio,
          fusoHorario,
        })
      : null;

    const sessaoF8 = criarServicosDaSessaoF8(ctxV2, {
      fonteDeDados,
      declaracoes,
      inicializadores,
      fusoHorario,
    });
    const repositorios = {
      ...catalogo,
      depositos: estoque.depositos,
      saldos: estoque.saldos,
      ...origens,
      ...precificacao,
      ...promocoes,
      ...pagamentos,
      vendas: vendas.vendas,
      ...sessaoF8,
    };
    const casosDeUso = { estoque: estoque.casosDeUso, vendas: vendas.casosDeUso };
    const vendasPendentes = criarStoreDeVendasPendentes(armazenamento);
    const herdadas = vendasPendentes.getState().pendentes.map((p) => p.id);
    const { aparelho } = adaptadores;
    const stores = criarColecoesDaSessao();
    const sessao = criarStoreDaSessao(conta, contexto, ator, acoes, assinatura.recursos, {
      ...(opcoes.avisos ? { avisos: opcoes.avisos } : {}),
      ...(opcoes.soLeitura !== undefined ? { soLeitura: opcoes.soLeitura } : {}),
      limites: assinatura.limites,
    });
    // Sem fonte registrada, o shell não ouve a configuração (`observarAlertas`): hoje, nenhuma leitura a mais.
    const alertas: AlertasDaSessao = {
      fontes: extensoes.fontesDeAlerta,
      ouvirConfiguracao: (aoMudar, aoFalhar) => dados.leitor.ouvirDocumento({ colecao: ALERTAS }, aoMudar, aoFalhar),
      hoje: () => diaNoFuso(adaptadores.relogio.agora(), fusoHorario),
      temRecurso: (recurso) => temRecursoNaSessao(recurso)(sessao.getState()),
    };
    return {
      repositorios,
      /** Os registros do domínio montados (F14-T02.b), para as telas. */
      registros: registrosDoDominio,
      vendasConsulta: vendas.consultaPaginada,
      relatorios,
      casosDeUso,
      contexto,
      corDaLoja: opcoes.corDaLoja ?? null, // A cor da loja (D-53), que o shell aplica; `null` = a padrão.
      dados,
      unidadeDeTrabalho: dados.unidadeDeTrabalho,
      armazenamento,
      relogio: adaptadores.relogio,
      geradorDeId: adaptadores.geradorDeId,
      contadorDeUso,
      sessao,
      /** As fontes de alerta montadas e a configuração que as liga (F14-T02.c), para a faixa de avisos do shell. */
      alertas,
      colecoes: stores,
      // O id da venda nasce no aparelho com o 1º item do carrinho (F13-T05, AF-27; plano §4.6, passo 1).
      carrinho: criarCarrinhoDaSessao(armazenamento, () => adaptadores.geradorDeId.novoId()),
      vendasPendentes,
      /** Confere as vendas pendentes herdadas do aparelho (F11-T03; `aoFalhar`, F14-T05); devolve a função que para. */
      reconciliarVendasPendentes: (aoRecusar: (vendaId: string) => void, aoFalhar?: (erro: ErroApp) => void) =>
        aparelho
          ? reconciliarVendasPendentes(
              vendasPendentes,
              herdadas,
              { esperarEnvios: (prazoMs) => aparelho.esperarEnvios(prazoMs), existe: vendas.vendas.existe },
              aoRecusar,
              aoFalhar ? { aoFalhar } : {},
            )
          : () => undefined,
      selecoes: criarSelecoesDaSessao(adaptadores.armazenamento, contexto, armazenamento, {
        origens: stores.origens,
        depositos: stores.depositos,
      }),
      rascunhos: { origens: criarRascunhoDasOrigens() },
      // Com o uso do plano, só com limite de cadastro e permissão (F14-T03.b, D-102): o "N de M" das telas.
      ligarColecoes: (avisar: AvisarFalhaDeLeitura) => {
        const parar = [
          ligarColecoes(stores, repositorios, avisar),
          ouvirUsoDoPlano(sessao, (aoMudar, aoFalhar) =>
            dados.leitor.ouvirDocumento({ colecao: USO_ATUAL }, aoMudar, aoFalhar),
          ),
        ];
        return () => parar.forEach((p) => p());
      },
    };
  };

  const entrada = criarEntradaNaLoja({
    participacoes,
    leitorGlobal,
    abrirDados: (onde) => fonteDeDados.abrirSessao(onde),
    relogio: adaptadores.relogio,
    usuario: servicosF8.usuario,
    acessoRegistrado: servicosF8.acessosDaPlataforma.registrado,
    chaves: { empresas: EMPRESAS, lojas: LOJAS },
    abrirSessao,
  });

  return {
    colecoes,
    eventos,
    extensoes,
    adaptadores,
    abrirSessao,
    sistema: criarRepositorioDoSistema(leitorGlobal, chaveDaColecao(COLECAO_DO_SISTEMA), DOCUMENTO_DO_APP),
    errosApp: servicosF8.errosApp,
    usuario: servicosF8.usuario,
    admin: servicosF8.admin,
    convitePublico: servicosF8.convitePublico,
    lojasDaConta: entrada.lojasDaConta,
    entrarNaLoja: entrada.entrarNaLoja,
  };
}

export type ComposicaoDoApp = ReturnType<typeof criarComposicaoDoApp>;
export type ComposicaoDaSessao = ReturnType<ComposicaoDoApp['abrirSessao']>;
