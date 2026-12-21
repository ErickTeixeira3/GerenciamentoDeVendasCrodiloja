// Raízes de composição v2 (F3-T09, F6-T02.f; D-59, D-62, D-68, D-72, D-73, D-83, D-84):
// - A do app junta os adaptadores (Firestore no app, memória nos testes), a fonte de participações v2 e os registros.
// - A da sessão é aberta para uma conta, empresa e loja e descartada na troca: Unidade de Trabalho, armazenamento local
//   com chaves da sessão, limites, contador de uso, repositórios e casos de uso v2, e a store da sessão com ator,
//   recursos do plano e avisos de situação (D-83).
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
import { ORIGENS } from '@modulos/origens/colecoes';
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
import type { Ator } from '@plataforma/acesso/acesso';
import { criarArmazenamentoDaSessao, type ArmazenamentoLocal } from '@plataforma/aplicacao/armazenamentoLocal';
import type { CacheDoAparelho } from '@plataforma/aplicacao/aparelho';
import type { Autenticacao, ContaLogada } from '@plataforma/aplicacao/autenticacao';
import {
  ATOR_SEM_ACESSO,
  atorNaEmpresa,
  lojasAcessiveis,
  podeNaLoja,
  type FonteDeParticipacoes,
  type LojaAcessivel,
} from '@plataforma/aplicacao/participacoes';
import type { ContadorDeUso, ContextoDaSessao, GeradorDeId, Relogio } from '@plataforma/aplicacao/portas';
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { PLANO_INTERNO, type Limites, type Recursos } from '@plataforma/assinatura/assinatura';
import { acessoPelaSituacao, type AvisoDaSituacao } from '@plataforma/assinatura/situacao';
import { dataDoInstante } from '@plataforma/dominio/datas';
import { erroApp, falha, sucesso, type Result } from '@plataforma/dominio/erros';
import type { IdentidadeDoEvento } from '@plataforma/dominio/eventos';
import {
  assinantesSemEvento,
  criarRegistroDeAssinantes,
  criarRegistroDeEventos,
  type AssinanteDeEvento,
} from '@plataforma/eventos/registros';
import { criarContadorDeUsoV2 } from '@plataforma/infra/contadorDeUso';
import type { DadosDaSessao, FonteDeDados } from '@plataforma/infra/fonteDeDados';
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
  COLECAO_DE_USUARIOS,
  COLECAO_DO_SISTEMA,
  COLECAO_DO_USO_ATUAL,
  COLECAO_DO_USO_DO_MES,
  DOCUMENTO_DO_APP,
} from '@plataforma/modulo.dados';
import { chaveDaColecao, criarRegistroDeColecoes, type DeclaracaoDeColecao } from '@plataforma/registros/colecoes';
import { conferirModulos, type ModuloDadosDef } from '@plataforma/registros/modulo';
import type { Registro } from '@plataforma/registros/registro';
import { criarStoreDaSessao } from '@plataforma/ui/sessao/store';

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

/** A empresa e a loja em que a conta entra (a conta vem à parte). */
export type EmpresaELoja = Omit<ContextoDaSessao, 'uid'>;

export interface OpcoesDaSessao {
  readonly assinatura?: { readonly limites: Limites; readonly recursos: Recursos };
  readonly avisos?: readonly AvisoDaSituacao[];
  readonly soLeitura?: boolean;
  readonly fusoHorario?: string;
  /** Dados já abertos da fonte (quando `entrarNaLoja` leu `Lojas/{lojaId}` antes). */
  readonly dados?: DadosDaSessao;
}

/** Pontos de extensão abertos ao app (D-73): recebem as entradas antes de congelar. */
export interface RegistrosDeExtensao {
  readonly assinantesDeEventos: Registro<AssinanteDeEvento>;
  readonly contribuidoresDoLoteDeVenda: Registro<ContribuidorDoLoteDeVendaV2>;
}

const FUSO_PADRAO = 'America/Sao_Paulo';
const EMPRESAS = chaveDaColecao(COLECAO_DE_EMPRESAS);
const LOJAS = chaveDaColecao(COLECAO_DE_LOJAS);
const MEMBROS = chaveDaColecao(COLECAO_DE_MEMBROS);
const USUARIOS = chaveDaColecao(COLECAO_DE_USUARIOS);
const AUDITORIA = chaveDaColecao(COLECAO_DE_AUDITORIA);
const USO_ATUAL = chaveDaColecao(COLECAO_DO_USO_ATUAL);
const USO_DO_MES = chaveDaColecao(COLECAO_DO_USO_DO_MES);

function extrairAssinatura(empresa: Dados | null) {
  const a = (empresa?.['assinatura'] ?? {}) as Dados;
  const limites = (a['limites'] ?? PLANO_INTERNO.limites) as Limites;
  const recursos = (a['recursos'] ?? PLANO_INTERNO.recursos) as Recursos;
  const testeAte = dataDoInstante(a['testeAte']);
  return { limites, recursos, testeAte };
}

function criarExtensoes(
  eventos: Registro<IdentidadeDoEvento>,
  registrar: (registros: RegistrosDeExtensao) => void,
): RegistrosDeExtensao {
  const extensoes: RegistrosDeExtensao = {
    assinantesDeEventos: criarRegistroDeAssinantes(),
    contribuidoresDoLoteDeVenda: criarRegistroDeContribuidoresDoLoteV2(),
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
) {
  const problemas = conferirModulos(modulos);
  if (problemas.length > 0) throw new Error(`Módulos com problema: ${problemas.join('; ')}`);
  const declaracoes = colecoesDosModulos(modulos);
  const colecoes = criarRegistroDeColecoes(declaracoes);
  const inicializadores = inicializadoresDosModulos(modulos);
  const eventos = criarRegistroDeEventos(eventosDosModulos(modulos)).congelar();
  const acoes = acoesDosModulos(modulos);
  const extensoes = criarExtensoes(eventos, registrarExtensoes);
  const fonteDeDados = adaptadores.criarFonteDeDados(colecoes);
  const servicosF8 = criarServicosGlobaisF8({
    fonteDeDados,
    autenticacao: adaptadores.autenticacao,
    relogio: adaptadores.relogio,
    geradorDeId: adaptadores.geradorDeId,
    armazenamento: adaptadores.armazenamento,
    appVersao: adaptadores.appVersao,
    inicializadores,
  });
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
    const precificacao = criarRepositoriosDaPrecificacaoV2(ctxV2, ORIGENS);
    const promocoes = criarRepositoriosDePromocoesV2(ctxV2);
    const pagamentos = criarRepositoriosDePagamentosV2(ctxV2);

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
    return {
      repositorios,
      vendasConsulta: vendas.consultaPaginada,
      relatorios,
      casosDeUso,
      contexto,
      dados,
      unidadeDeTrabalho: dados.unidadeDeTrabalho,
      armazenamento,
      relogio: adaptadores.relogio,
      geradorDeId: adaptadores.geradorDeId,
      contadorDeUso,
      sessao: criarStoreDaSessao(conta, contexto, ator, acoes, assinatura.recursos, {
        ...(opcoes.avisos ? { avisos: opcoes.avisos } : {}),
        ...(opcoes.soLeitura !== undefined ? { soLeitura: opcoes.soLeitura } : {}),
      }),
      colecoes: stores,
      carrinho: criarCarrinhoDaSessao(armazenamento),
      vendasPendentes,
      /** Confere as vendas pendentes herdadas do aparelho (F11-T03); devolve a função que para. */
      reconciliarVendasPendentes: (aoRecusar: (vendaId: string) => void): (() => void) =>
        aparelho
          ? reconciliarVendasPendentes(
              vendasPendentes,
              herdadas,
              { esperarEnvios: (prazoMs) => aparelho.esperarEnvios(prazoMs), existe: vendas.vendas.existe },
              aoRecusar,
            )
          : () => undefined,
      selecoes: criarSelecoesDaSessao(adaptadores.armazenamento, contexto, armazenamento, stores),
      rascunhos: { origens: criarRascunhoDasOrigens() },
      ligarColecoes: (avisar: AvisarFalhaDeLeitura) => ligarColecoes(stores, repositorios, avisar),
    };
  };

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
    async lojasDaConta(conta: ContaLogada): Promise<Result<readonly LojaAcessivel[]>> {
      const r = await participacoes.daConta(conta.uid);
      return r.ok ? sucesso(lojasAcessiveis(r.valor)) : r;
    },
    async entrarNaLoja(conta: ContaLogada, onde: EmpresaELoja) {
      const r = await participacoes.daConta(conta.uid);
      if (!r.ok) return r;
      const ator = atorNaEmpresa(r.valor, onde.empresaId);
      const participa = ator.admin || r.valor.participacoes.some((p) => p.empresaId === onde.empresaId);
      let opcoes: OpcoesDaSessao = {};
      if (participa) {
        const empresaDoc = await leitorGlobal.lerDocumento({ colecao: EMPRESAS, id: onde.empresaId }).catch(() => null);
        const assinatura = extrairAssinatura(empresaDoc);
        let avisos: readonly AvisoDaSituacao[] = [];
        let soLeitura = false;
        if (empresaDoc) {
          const situacao = String(empresaDoc['situacao'] ?? 'ativa');
          const situacaoLojas = (empresaDoc['situacaoLojas'] ?? {}) as Readonly<Record<string, string>>;
          const acesso = acessoPelaSituacao(
            { situacao, testeAte: assinatura.testeAte, situacaoLojas },
            onde.lojaId,
            ator.admin,
            adaptadores.relogio.agora(),
          );
          if (!acesso.entra) return falha(erroApp('acesso.negado', { detalhes: { motivo: acesso.motivo } }));
          avisos = acesso.avisos;
          soLeitura = acesso.soLeitura;
        }
        const dados = fonteDeDados.abrirSessao(onde);
        const lojaDoc = await dados.leitor.lerDocumento({ colecao: LOJAS, id: onde.lojaId }).catch(() => null);
        const fuso = (lojaDoc?.['localizacao'] as Dados | undefined)?.['fusoHorario'];
        opcoes = {
          assinatura: { limites: assinatura.limites, recursos: assinatura.recursos },
          avisos,
          soLeitura,
          fusoHorario: typeof fuso === 'string' && fuso ? fuso : FUSO_PADRAO,
          dados,
        };
        void fonteDeDados.salvarUltimoContexto(USUARIOS, conta.uid, onde);
      }
      return sucesso(abrirSessao(conta, onde, ator, opcoes));
    },
  };
}

export type ComposicaoDoApp = ReturnType<typeof criarComposicaoDoApp>;
export type ComposicaoDaSessao = ReturnType<ComposicaoDoApp['abrirSessao']>;
