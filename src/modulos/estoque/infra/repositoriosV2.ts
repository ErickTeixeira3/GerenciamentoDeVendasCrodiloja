// Repositório v2 do estoque (F6-T02.c; D-43, D-59, D-74, D-84; A3, M14): `Depositos` (entidade da empresa, com
// `lojaIds`), o contador `Estoques/{depositoId}` criado junto com o depósito, o depósito padrão em
// `Lojas/{l}/Configuracoes/estoque` e os casos de uso v2 (`aplicacao/estoqueV2.ts`). A sessão recebe os depósitos
// como entidades, com `padrao` vindo da configuração da loja, e os saldos da loja (F13-T01; desde a F13-T06, sem o
// formato de hoje das telas). O catálogo, abaixo do estoque, recebe pelo `app/` a porta `paraOCatalogo` (o
// acerto do campo de estoque do formulário).
// A exclusão do depósito é retomável (F11-T07.a, D-95 e D-96; `aplicacao/exclusaoDoDeposito.ts`).
import type { Dados, Escritas } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { dataDoInstante } from '@plataforma/dominio/datas';
import { erroApp, falha, resultadoDe, sucesso, type Result } from '@plataforma/dominio/erros';
import type { EventoDeDominio } from '@plataforma/dominio/eventos';
import { ouvirComEstado, type DocumentoLido, type EstadoDaLeitura } from '@plataforma/infra/leitura';
import { ordenarDocumentos, type OrdemDaLeitura } from '@plataforma/infra/leituraConsultas';
import {
  criarContadoresV2,
  criarEntidadesV2,
  criarRegistrosV2,
  gravarEConfirmar,
} from '@plataforma/infra/repositorioBaseV2';
import {
  criarRepositorioDeTelaV2,
  DOCUMENTO_INEXISTENTE,
  type ContextoDoRepositorioV2,
} from '@plataforma/infra/repositorioDeTelaV2';
import { definirDepositoPadraoV2, escreverDepositoPadraoV2 } from '../aplicacao/depositoPadraoV2';
import {
  ajustarEstoqueV2,
  definirEstoqueV2,
  escreverOperacaoDeEstoque,
  reporEstoqueV2,
  SEM_DEPOSITO,
  type AjusteDeEstoque,
  type DefinicaoDeEstoque,
  type DependenciasDoEstoqueV2,
  type ItemDaReposicao,
} from '../aplicacao/estoqueV2';
import {
  enviarOperacoesDaExclusao,
  escreverOperacaoDaExclusao,
  novoPadraoAoExcluir,
  planejarEsvaziamento,
  type ParticipantesDaExclusaoDoDeposito,
} from '../aplicacao/exclusaoDoDeposito';
import {
  transferirEstoqueV2,
  type MovimentoDeEstoqueDto,
  type TransferenciaDeEstoque,
} from '../aplicacao/transferenciaV2';
import { CONFIGURACAO_DO_ESTOQUE, DEPOSITOS, ESTOQUES, MOVIMENTOS_DE_ESTOQUE } from '../colecoes';
import type { Deposito, SaldosPorDeposito } from '../dominio/deposito';

/** O `estoqueMinimo` gravado (E-27, `schemaVersao` 3), só com os inteiros não negativos; sem o campo, `null`. */
const estoqueMinimoDe = (valor: unknown): Readonly<Record<string, number>> | null =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor)
    ? Object.fromEntries(
        Object.entries(valor).filter((par): par is [string, number] => Number.isInteger(par[1]) && par[1] >= 0),
      )
    : null;

/** O depósito v2 como o código novo o vê; `padrao` é o depósito que a configuração da loja aponta. */
const depositoDeV2 = (id: string, dados: Dados, padraoId: unknown): Deposito => {
  const estoqueMinimo = estoqueMinimoDe(dados['estoqueMinimo']);
  return {
    id,
    nome: (typeof dados['nome'] === 'string' && dados['nome']) || 'Depósito sem nome',
    descricao: typeof dados['descricao'] === 'string' ? dados['descricao'] : '',
    padrao: id === padraoId,
    excluido: Boolean(dados['excluido']),
    ...(estoqueMinimo ? { estoqueMinimo } : {}),
  };
};

/** O depósito novo, como a tela de depósitos o envia (F13-T07: só o objeto; antes, também o nome em texto). */
export interface DadosDoNovoDeposito {
  readonly nome: string;
  readonly descricao?: string;
  readonly padrao?: boolean;
}

/** O acerto do campo de estoque do formulário do produto (até a F7-T08, A4), no lote do produto; devolve quem publica. */
export type AcertoDeEstoque = (
  escritas: Escritas,
  acerto: { readonly produtoId: string; readonly varianteId: string; readonly delta: number; readonly motivo: string },
) => () => void;

export type { MovimentoDeEstoqueDto };

const movimentoDeDocumentoV2 = (id: string, dados: Dados): MovimentoDeEstoqueDto => ({
  id,
  produtoId: typeof dados['produtoId'] === 'string' ? dados['produtoId'] : '',
  varianteId: typeof dados['varianteId'] === 'string' ? dados['varianteId'] : '',
  depositoId: typeof dados['depositoId'] === 'string' ? dados['depositoId'] : '',
  delta: typeof dados['delta'] === 'number' ? dados['delta'] : 0,
  tipo: typeof dados['tipo'] === 'string' ? dados['tipo'] : '',
  motivo: typeof dados['motivo'] === 'string' ? dados['motivo'] : '',
  uid: typeof dados['uid'] === 'string' ? dados['uid'] : '',
  em: dataDoInstante(dados['registradoEm'] ?? dados['em']),
});

/** O Firestore aceita no máximo 30 valores num filtro `in`. */
const DEPOSITOS_POR_CONSULTA = 30;
const MAIS_NOVOS_ANTES: OrdemDaLeitura = { campo: 'em', direcao: 'desc' };

const daLoja = (dados: Dados, lojaId: string): boolean =>
  Array.isArray(dados['lojaIds']) && (dados['lojaIds'] as unknown[]).includes(lojaId);

const saldosDe = (porVariante: unknown): Record<string, number> =>
  Object.fromEntries(
    Object.entries((porVariante ?? {}) as Readonly<Record<string, unknown>>).filter(
      (par): par is [string, number] => typeof par[1] === 'number',
    ),
  );

export interface OpcoesDoEstoqueV2 {
  /** Quem desfaz, no último lote da exclusão, um vínculo com o depósito (as origens; o `app/` registra, D-73). */
  readonly participantesDaExclusao?: ParticipantesDaExclusaoDoDeposito;
  /** Entrega o `EstoqueAjustado` aos assinantes, depois da gravação no aparelho (D-69; o `app/` liga). */
  readonly publicar?: (evento: EventoDeDominio) => void;
}

export function criarRepositoriosDoEstoqueV2(ctx: ContextoDoRepositorioV2, opcoes: OpcoesDoEstoqueV2 = {}) {
  const base = criarRepositorioDeTelaV2(DEPOSITOS, ctx, { entidade: 'Deposito', versionada: false, daLoja: false });
  const configuracao = criarEntidadesV2(CONFIGURACAO_DO_ESTOQUE, ctx, {
    entidade: 'ConfiguracaoEstoque',
    versionada: false,
    lojaId: ctx.lojaId,
    porDocumento: true,
  });
  const estoques = criarContadoresV2(ESTOQUES);
  const lerConfiguracao = () => configuracao.lerDoCache(ctx.lojaId);
  const depositoPadrao = async (): Promise<string | null> => {
    const id = (await lerConfiguracao())?.['depositoPadraoId'];
    return typeof id === 'string' && id ? id : null;
  };
  const deps: DependenciasDoEstoqueV2 = {
    unidadeDeTrabalho: ctx.unidadeDeTrabalho,
    relogio: ctx.relogio,
    geradorDeId: ctx.geradorDeId,
    lojaId: ctx.lojaId,
    appVersao: ctx.appVersao,
    estoques,
    alvoDoEstoque: (depositoId) => ({ colecao: ESTOQUES, id: depositoId }),
    movimentos: criarRegistrosV2(MOVIMENTOS_DE_ESTOQUE, ctx),
    auditoria: criarRegistrosV2(ctx.auditoria, ctx),
    depositoPadrao,
    publicar: opcoes.publicar ?? (() => undefined),
  };
  const padrao = { unidadeDeTrabalho: ctx.unidadeDeTrabalho, configuracao, lojaId: ctx.lojaId };
  const contar = (escritas: Escritas, quantidade: number, operacao: string) =>
    ctx.contadorDeUso.contar(escritas, { recurso: 'depositos', quantidade, em: ctx.relogio.agora(), operacao });

  const depositos = {
    /**
     * Os depósitos da loja, excluídos inclusive, com `padrao` vindo de `Configuracoes/estoque`: só fica pronto quando
     * os dois chegaram, e a falha de qualquer um é a da lista.
     */
    ouvir(aoMudar: (estado: EstadoDaLeitura<Deposito[]>) => void): () => void {
      return ouvirComEstado<Deposito[]>((pronto, falhou) => {
        let docs: readonly DocumentoLido[] | null = null;
        let config: Dados | null | undefined;
        const emitir = () => {
          if (docs === null || config === undefined) return;
          const padraoId = config?.['depositoPadraoId'] ?? null;
          pronto(docs.filter((d) => daLoja(d.dados, ctx.lojaId)).map((d) => depositoDeV2(d.id, d.dados, padraoId)));
        };
        const pararDepositos = base.ouvirDocumentos((d) => {
          docs = d;
          emitir();
        }, falhou);
        const pararConfig = ctx.leitor.ouvirDocumento(
          { colecao: CONFIGURACAO_DO_ESTOQUE },
          (c) => {
            config = c;
            emitir();
          },
          falhou,
        );
        return () => {
          pararDepositos();
          pararConfig();
        };
      }, aoMudar);
    },

    /** O depósito padrão da loja (`Configuracoes/estoque`), o mesmo que a venda usa sem depósito (F11-T04). */
    lerPadrao: depositoPadrao,

    /** Cria o depósito na loja da sessão, com o contador `Estoques/{id}` vazio e o uso (+1), no mesmo lote. */
    async criar(dados: DadosDoNovoDeposito): Promise<Result<{ readonly id: string }>> {
      const nome = dados.nome.trim();
      const descricao = (dados.descricao ?? '').trim();
      const ehPadrao = dados.padrao === true;
      const limite = await ctx.limites.conferir('depositos');
      if (!limite.ok) return limite;
      const config = ehPadrao ? await lerConfiguracao() : null;
      const lojaIds = [ctx.lojaId];
      return base.criar(
        { nome, descricao, lojaIds },
        { acao: 'criar', resumo: `Depósito "${nome}" criado` },
        {
          extras: (lote, gravacao) => {
            estoques.incrementar(lote, gravacao.id, {}, gravacao.auditoriaId, {
              porVariante: {},
              porLote: {},
              lojaIds,
            });
            contar(lote, 1, gravacao.auditoriaId);
            if (ehPadrao) escreverDepositoPadraoV2(padrao, lote, config, gravacao.id);
          },
        },
      );
    },

    /** Nome e descrição no depósito; `padrao` na configuração da loja. */
    async atualizar(
      id: string,
      dados: { readonly nome?: string; readonly descricao?: string; readonly padrao?: unknown },
    ): Promise<Result<void>> {
      const campos: Record<string, unknown> = {};
      if (dados.nome !== undefined) campos['nome'] = dados.nome.trim();
      if (dados.descricao !== undefined) campos['descricao'] = dados.descricao.trim();
      const anterior = Object.keys(campos).length > 0 ? await base.lerDoCache(id) : null;
      if (Object.keys(campos).length > 0 && !anterior) {
        return falha(erroApp(DOCUMENTO_INEXISTENTE, { detalhes: { colecao: DEPOSITOS, id } }));
      }
      const config = dados.padrao === undefined ? null : await lerConfiguracao();
      const padraoAtual = config?.['depositoPadraoId'] ?? null;
      const novoPadrao =
        dados.padrao === undefined ? undefined : dados.padrao ? id : padraoAtual === id ? null : padraoAtual;
      if (!anterior && (novoPadrao === undefined || novoPadrao === padraoAtual)) return sucesso(undefined);
      return gravarEConfirmar(ctx.unidadeDeTrabalho, (lote) => {
        if (anterior) base.entidades.editar(lote, id, anterior, campos, { acao: 'editar' });
        if (novoPadrao !== undefined && novoPadrao !== padraoAtual) {
          escreverDepositoPadraoV2(padrao, lote, config, novoPadrao as string | null);
        }
      });
    },

    /**
     * Exclusão lógica retomável (F11-T07.a; AF-08, D-95, D-96): transfere (se indicado) ou zera os saldos (decisão 2a)
     * em operações auditadas, e o último lote leva a última operação, a exclusão, o padrão novo, o uso (−1) e as origens
     * desligadas. Uma falha antes do último lote deixa o depósito ativo; repetir lê o saldo que sobrou e termina.
     */
    async excluir(id: string, escolha?: { readonly transferirParaId?: string }): Promise<Result<void>> {
      const anterior = await base.lerDoCache(id);
      if (!anterior) return falha(erroApp(DOCUMENTO_INEXISTENTE, { detalhes: { colecao: DEPOSITOS, id } }));
      if (anterior['excluido'] === true) return sucesso(undefined);
      const destino = escolha?.transferirParaId && escolha.transferirParaId !== id ? escolha.transferirParaId : null;
      // Sem rede e fora do cache, a leitura falha com o motivo, e a exclusão não segue com o padrão ou os saldos
      // errados (F14-T05, AF-51).
      const configLida = await resultadoDe(ctx.leitor.lerDocumento({ colecao: CONFIGURACAO_DO_ESTOQUE }));
      if (!configLida.ok) return configLida;
      const config = configLida.valor ?? (await lerConfiguracao());
      const outros = (await ctx.leitor.lerColecaoDoCache(DEPOSITOS))
        .filter((d) => d.id !== id && d.dados['excluido'] !== true && daLoja(d.dados, ctx.lojaId))
        .map((d) => ({ id: d.id, nome: typeof d.dados['nome'] === 'string' ? d.dados['nome'] : '' }));
      const padraoAtual = typeof config?.['depositoPadraoId'] === 'string' ? config['depositoPadraoId'] : null;
      const novoPadrao = novoPadraoAoExcluir(id, padraoAtual, destino, outros);
      if (!novoPadrao.ok) return novoPadrao;
      const alvoEstoque = deps.alvoDoEstoque(id);
      const estoqueLido = await resultadoDe(ctx.leitor.lerDocumento(alvoEstoque));
      if (!estoqueLido.ok) return estoqueLido;
      const estoqueAtual = estoqueLido.valor ?? (await ctx.leitor.lerDoCache(alvoEstoque));
      const porVariante = (estoqueAtual?.['porVariante'] ?? {}) as Readonly<Record<string, unknown>>;
      const operacoes = planejarEsvaziamento(id, destino, porVariante);
      const participantes = opcoes.participantesDaExclusao?.entradas() ?? [];
      const desligar = await Promise.all(participantes.map(([, p]) => p.preparar(id)));
      const antes = await enviarOperacoesDaExclusao(deps, operacoes.slice(0, -1));
      if (!antes.ok) return antes;
      const ultima = operacoes.at(-1);
      let evento: EventoDeDominio | null = null;
      const resultado = await base.excluir(id, { acao: 'excluir' }, (lote, gravacao) => {
        if (ultima) evento = escreverOperacaoDaExclusao(deps, lote, ultima);
        contar(lote, -1, gravacao.auditoriaId);
        if (novoPadrao.valor !== undefined) escreverDepositoPadraoV2(padrao, lote, config, novoPadrao.valor);
        for (const escrever of desligar) escrever(lote);
      });
      if (resultado.ok && evento) deps.publicar(evento);
      return resultado;
    },

    /** Desfaz a exclusão: confere o limite do plano e soma o uso (+1). */
    async restaurar(id: string): Promise<Result<void>> {
      const anterior = await base.lerDoCache(id);
      if (!anterior) return falha(erroApp(DOCUMENTO_INEXISTENTE, { detalhes: { colecao: DEPOSITOS, id } }));
      if (anterior['excluido'] !== true) return sucesso(undefined);
      const limite = await ctx.limites.conferir('depositos');
      if (!limite.ok) return limite;
      return base.restaurar(id, { acao: 'restaurar' }, (lote, gravacao) => contar(lote, 1, gravacao.auditoriaId));
    },
  };

  /** Os casos de uso da tela de estoque, com as assinaturas de hoje (`AcoesDoEstoque`). */
  const casosDeUso = {
    definir: (definicao: DefinicaoDeEstoque) => definirEstoqueV2(deps, definicao),
    ajustar: (ajuste: AjusteDeEstoque) => ajustarEstoqueV2(deps, ajuste),
    repor: (itens: readonly ItemDaReposicao[], depositoId: string | null) => reporEstoqueV2(deps, itens, depositoId),
    transferir: (transferencia: TransferenciaDeEstoque) => transferirEstoqueV2(deps, transferencia),
    /** Os últimos movimentos do produto nos depósitos dados: os da loja (F15-T05.e, AF-71), e não os da empresa. */
    async listarMovimentos(
      produtoId: string,
      depositoIds: readonly string[],
      limite = 50,
    ): Promise<MovimentoDeEstoqueDto[]> {
      const consultas: Promise<readonly DocumentoLido[]>[] = [];
      for (let i = 0; i < depositoIds.length; i += DEPOSITOS_POR_CONSULTA) {
        const filtros = [
          { campo: 'produtoId', op: '==', valor: produtoId },
          { campo: 'depositoId', op: 'in', valor: depositoIds.slice(i, i + DEPOSITOS_POR_CONSULTA) },
        ] as const;
        consultas.push(ctx.leitor.consultarColecao(MOVIMENTOS_DE_ESTOQUE, filtros, MAIS_NOVOS_ANTES, limite));
      }
      const docs = ordenarDocumentos((await Promise.all(consultas)).flat(), MAIS_NOVOS_ANTES);
      return docs.slice(0, limite).map((d) => movimentoDeDocumentoV2(d.id, d.dados));
    },
    /** A lista da tela (`ids`) não é mais necessária: o padrão é um campo só. */
    definirDepositoPadrao: (depositoId: string, _ids: readonly string[] = []) =>
      definirDepositoPadraoV2(padrao, depositoId),
  };

  /** Os saldos dos depósitos da loja (`Estoques`), por variante: uma coleção da sessão (F13-T01). */
  const saldos = {
    ouvir: (aoMudar: (estado: EstadoDaLeitura<SaldosPorDeposito>) => void): (() => void) =>
      ouvirComEstado<SaldosPorDeposito>(
        (pronto, falhou) =>
          ctx.leitor.ouvirColecao(
            ESTOQUES,
            null,
            (docs) =>
              pronto(
                Object.fromEntries(
                  docs.filter((d) => daLoja(d.dados, ctx.lojaId)).map((d) => [d.id, saldosDe(d.dados['porVariante'])]),
                ),
              ),
            falhou,
          ),
        aoMudar,
      ),
  };

  /** O que o catálogo precisa do estoque (o `app/` liga; D-73): o acerto do campo de estoque do formulário. */
  const paraOCatalogo = {
    /** Lê o depósito padrão da loja do cache e devolve quem grava o acerto (um movimento DEFINICAO) num lote. */
    async prepararAcerto(): Promise<Result<AcertoDeEstoque>> {
      const depositoId = await depositoPadrao();
      if (!depositoId) return falha(erroApp(SEM_DEPOSITO));
      return sucesso((escritas, a) => {
        if (a.delta === 0) return () => undefined;
        const evento = escreverOperacaoDeEstoque(
          deps,
          escritas,
          {
            entidade: 'Movimento',
            id: ctx.geradorDeId.novoId(),
            acao: 'definir',
            resumo: `Estoque do produto acertado pelo formulário (${a.delta > 0 ? '+' : ''}${a.delta})`,
          },
          [
            {
              produtoId: a.produtoId,
              varianteId: a.varianteId,
              depositoId,
              delta: a.delta,
              tipo: 'DEFINICAO',
              motivo: a.motivo,
            },
          ],
        );
        return () => deps.publicar(evento);
      });
    },
  };

  /**
   * O que a venda v2 usa (F6-T02.e, pelo `app/`): o contador `Estoques` para `aplicarDeltasDeEstoqueV2` no lote da venda, o
   * depósito padrão da loja (a origem sem depósito vende dele) e o nome do depósito, do cache (F14-T07.a, D-104).
   */
  const paraAVenda = {
    estoques,
    depositoPadrao,
    async nomeDoDeposito(depositoId: string): Promise<string | null> {
      const nome = (await ctx.leitor.lerDoCache({ colecao: DEPOSITOS, id: depositoId }))?.['nome'];
      return typeof nome === 'string' ? nome : null;
    },
  };

  return { depositos, saldos, casosDeUso, paraOCatalogo, paraAVenda };
}
