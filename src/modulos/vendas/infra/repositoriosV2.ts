// Repositório v2 das vendas (F6-T02.e; D-13, D-20, D-29, D-43, D-55, D-68, D-74, D-75, D-84; A6, M1, M2):
// - Leitura para a tela no formato de hoje (`vendaParaTelaV1`), juntando `VendasCustos` e `ProdutosCustos` só quando
//   `veCusto` é verdadeiro (D-29: quem não vê custo não abre listener nessas coleções e recebe `precoCusto: 0`).
// - Escrita pelos casos de uso v2 (`vendasV2.ts`): `registrar` num lote sem leitura de rede (monta `contextoPreco`,
//   `produtoVersao` e referências só do cache), `editar` e `cancelar` em transação preservando campos imutáveis.
//   Desde a F13-T05 (AF-27), `registrar` usa o id da venda do rascunho; se a venda com esse id já está no cache do
//   aparelho (gravada antes de o carrinho ser limpo), nada é gravado de novo, e a resposta diz `jaRegistrada`.
import { bp, centavos, type Ajuste } from '@plataforma/dominio/dinheiro';
import { diaNoFuso } from '@plataforma/dominio/datas';
import { erroApp, falha, sucesso, type Result } from '@plataforma/dominio/erros';
import type { ContadoresV2 } from '@plataforma/aplicacao/documentosV2';
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import type { AoFalhar, DocumentoLido } from '@plataforma/infra/leitura';
import { criarEntidadesV2 } from '@plataforma/infra/repositorioBaseV2';
import type { ContextoDoRepositorioV2 } from '@plataforma/infra/repositorioDeTelaV2';
import type { AoMudarTelaV1, ObjetoDaTelaV1 } from '@plataforma/infra/telaV1';
import { listaComExcluidos } from '@plataforma/infra/listasDeTela';
import { CUSTOS_DAS_VENDAS, VENDAS } from '../colecoes';
import { criarFonteDeHistoricoPaginadoV2 } from './consultaVendasV2';
import {
  cancelarVendaV2,
  editarVendaV2,
  registrarVendaV2,
  type DependenciasDeVendasV2,
  type DocumentoDaVendaV1,
  type ProdutosDaVendaV2,
  type VendaRegistradaNoAparelho,
  type VendasV2,
} from '../aplicacao/vendasV2';
import { produtoDaLinhaV2 } from '../dominio/estoqueDaVendaV2';
import { CANAL_PDV, type VendaV2 } from '../dominio/vendaV2';
import { edicaoV2ParaVendaV2 } from './edicaoParaVendaV2';
import { camposAlteradosDaVendaV2, vendaDeDocumentoV2, vendaParaDocumentoV2 } from './mapperV2';
import {
  conteudoDaTelaV1,
  idDaTela,
  primeiroTexto,
  type ProdutoDaLinha,
  type ReferenciasDaTela,
} from './vendaDaTelaV1';
import { custoDoItemV2, enriquecerVendaParaHistorico, instanteGravado } from './vendaParaTelaV1';
import { conteudoDoPdvV2, ehVendaDoPdvV2 } from './vendaV2DoPdv';

/** Chaves das coleções que o repositório lê do cache ou ouve para montar custos, nomes e `contextoPreco`. */
export interface ColecoesParaVendasV2 {
  readonly categorias: string;
  readonly colecoes: string;
  readonly produtos: string;
  readonly custosDosProdutos: string;
  readonly depositos: string;
  readonly regras: string;
  readonly promocoes: string;
  readonly formas: string;
}

export interface OpcoesDeVendasV2 extends Pick<
  DependenciasDeVendasV2,
  'contribuidores' | 'assinantes' | 'aoFalharAssinante' | 'tipos'
> {
  /** O `paraAVenda` do módulo de estoque: contador `Estoques` e depósito padrão da loja. */
  readonly estoque: {
    readonly estoques: ContadoresV2;
    readonly depositoPadrao: () => Promise<string | null>;
  };
  readonly colecoes: ColecoesParaVendasV2;
  /** Nome ou e-mail de quem vende (gravado em `vendedorNome`). */
  readonly autorNome: () => string;
  /** Fuso horário da loja (ex.: `America/Sao_Paulo`), para gravar `dia` na auditoria. */
  readonly fusoHorario: string;
  /** D-29: só quem vê custo lê `VendasCustos` e `ProdutosCustos`; quem não vê recebe `precoCusto: 0`. */
  readonly veCusto?: boolean;
}

const VERSAO_MOTOR_V1 = 'checkout@1';
const SEM_DEPOSITO = 'estoque.semDeposito';

function extrairProduto(dados: Dados): { linha: ProdutoDaLinha; baixa: ReturnType<typeof produtoDaLinhaV2> } {
  const variantes = Array.isArray(dados['variantes']) ? (dados['variantes'] as readonly Dados[]) : [];
  const primeira = variantes[0];
  return {
    linha: {
      versao: typeof dados['versao'] === 'number' ? dados['versao'] : null,
      tipo: typeof dados['tipo'] === 'string' ? dados['tipo'] : 'simples',
      unidade: typeof primeira?.['unidade'] === 'string' ? primeira['unidade'] : 'un',
    },
    baixa: {
      tipo: typeof dados['tipo'] === 'string' ? dados['tipo'] : 'simples',
      controlaEstoque: dados['controlaEstoque'] !== false,
      componentes: Array.isArray(dados['componentes'])
        ? (dados['componentes'] as ReturnType<typeof produtoDaLinhaV2>['componentes'])
        : [],
    },
  };
}

const mapaDeNomes = (docs: readonly DocumentoLido[]): Map<string, string> =>
  new Map(docs.map((d) => [d.id, primeiroTexto(d.dados['nome'])]));

const versaoDe = (dados: Dados | null): number | null =>
  typeof dados?.['versao'] === 'number' && Number.isInteger(dados['versao']) && dados['versao'] >= 1
    ? dados['versao']
    : null;

const comissaoDaRegra = (regra: Dados | null): Ajuste | null => {
  const c = regra?.['comissao'] as Dados | null | undefined;
  if (!c) return null;
  if (c['modo'] === 'percentual' && typeof c['bp'] === 'number') return { modo: 'percentual', bp: bp(c['bp']) };
  if (c['modo'] === 'valor' && typeof c['centavos'] === 'number')
    return { modo: 'valor', centavos: centavos(c['centavos']) };
  return null;
};

export function criarRepositoriosDeVendasV2(ctx: ContextoDoRepositorioV2, opcoes: OpcoesDeVendasV2) {
  const entidades = criarEntidadesV2(VENDAS, ctx, { entidade: 'Venda', versionada: false, lojaId: ctx.lojaId });
  const veCusto = opcoes.veCusto ?? true;

  const vendasV2: VendasV2 = {
    novoId: () => ctx.geradorDeId.novoId(),
    criar: (escritas, id, venda, autoria) => entidades.criar(escritas, vendaParaDocumentoV2(venda), autoria, id),
    async ler(t, id) {
      const dados = await t.ler(entidades.alvo(id));
      if (!dados) return null;
      return { versao: Number(dados['versao']) || 1, venda: vendaDeDocumentoV2(dados), dados };
    },
    editar(escritas, id, lida, nova, autoria) {
      const docNovo = vendaParaDocumentoV2(nova, {
        cancelamentoNoServidor: nova.status === 'cancelada' && lida.venda.status === 'ativa',
      });
      return entidades.editar(escritas, id, lida.dados, camposAlteradosDaVendaV2(lida.dados, docNovo), autoria);
    },
  };

  const deps: DependenciasDeVendasV2 = {
    unidadeDeTrabalho: ctx.unidadeDeTrabalho,
    relogio: ctx.relogio,
    uid: ctx.uid,
    diaDe: (em) => diaNoFuso(em, opcoes.fusoHorario),
    vendas: vendasV2,
    estoques: opcoes.estoque.estoques,
    contadorDeUso: ctx.contadorDeUso,
    contribuidores: opcoes.contribuidores,
    assinantes: opcoes.assinantes,
    aoFalharAssinante: opcoes.aoFalharAssinante,
    ...(opcoes.tipos ? { tipos: opcoes.tipos } : {}),
  };

  /** Escuta ordenada por `registradaEm` desc; se a consulta ordenada falhar, cai para a leitura sem ordenação (M8). */
  const ouvirVendas = (aoMudar: (docs: readonly DocumentoLido[]) => void, aoFalhar: AoFalhar) => {
    let cancelarReserva: (() => void) | null = null;
    const cancelar = ctx.leitor.ouvirColecao(VENDAS, { campo: 'registradaEm', direcao: 'desc' }, aoMudar, (erro) => {
      console.warn('Fallback ao escutar Vendas:', erro.causa ?? erro);
      cancelarReserva = ctx.leitor.ouvirColecao(VENDAS, null, aoMudar, aoFalhar);
    });
    return () => {
      cancelar();
      cancelarReserva?.();
    };
  };

  function ouvirParaTelaV1(aoMudar: AoMudarTelaV1, aoFalhar: AoFalhar): () => void {
    let vendasDocs: readonly DocumentoLido[] | null = null;
    let custosVendas: ReadonlyMap<string, Dados> | null = veCusto ? null : new Map();
    let custosProdutos: ReadonlyMap<string, Dados> | null = veCusto ? null : new Map();
    const emitir = () => {
      if (vendasDocs === null || custosVendas === null || custosProdutos === null) return;
      const [cv, cp] = [custosVendas, custosProdutos];
      aoMudar(
        listaComExcluidos(
          vendasDocs.map((d): ObjetoDaTelaV1 => {
            const em = instanteGravado(d.dados['registradaEm']) ?? undefined;
            const custoDaVenda = cv.get(d.id);
            return enriquecerVendaParaHistorico(d.id, d.dados, (item) =>
              veCusto ? custoDoItemV2(item, custoDaVenda, cp.get(String(item['produtoId'] ?? '')), em) : 0,
            ) as ObjetoDaTelaV1;
          }),
        ),
      );
    };
    const parar = [
      ouvirVendas((docs) => {
        vendasDocs = docs;
        emitir();
      }, aoFalhar),
    ];
    if (veCusto) {
      parar.push(
        ctx.leitor.ouvirColecao(
          CUSTOS_DAS_VENDAS,
          null,
          (docs) => {
            custosVendas = new Map(docs.map((d) => [d.id, d.dados]));
            emitir();
          },
          aoFalhar,
        ),
        ctx.leitor.ouvirColecao(
          opcoes.colecoes.custosDosProdutos,
          null,
          (docs) => {
            custosProdutos = new Map(docs.map((d) => [d.id, d.dados]));
            emitir();
          },
          aoFalhar,
        ),
      );
    }
    return () => parar.forEach((p) => p());
  }

  /** Lê categorias, coleções e produtos das linhas só do cache do aparelho (sem rede). */
  async function carregarReferencias(doc: DocumentoDaVendaV1): Promise<{
    referencias: ReferenciasDaTela;
    produtosParaBaixa: ProdutosDaVendaV2;
  }> {
    const itens = Array.isArray(doc['itens']) ? (doc['itens'] as readonly Dados[]) : [];
    const idsProdutos = [...new Set(itens.map((i) => idDaTela(i['produtoId'])).filter((x): x is string => Boolean(x)))];
    const [cats, cols, ...prods] = await Promise.all([
      ctx.leitor.lerColecaoDoCache(opcoes.colecoes.categorias),
      ctx.leitor.lerColecaoDoCache(opcoes.colecoes.colecoes),
      ...idsProdutos.map((id) => ctx.leitor.lerDoCache({ colecao: opcoes.colecoes.produtos, id })),
    ]);
    const linhasPorId = new Map<string, ProdutoDaLinha>();
    const paraBaixa = new Map<string, ReturnType<typeof produtoDaLinhaV2>>();
    idsProdutos.forEach((id, idx) => {
      const dados = prods[idx];
      if (!dados) return;
      const { linha, baixa } = extrairProduto(dados);
      linhasPorId.set(id, linha);
      paraBaixa.set(id, baixa);
    });
    return {
      referencias: {
        categorias: mapaDeNomes(cats),
        colecoes: mapaDeNomes(cols),
        produto: (id) => linhasPorId.get(id) ?? null,
      },
      produtosParaBaixa: paraBaixa,
    };
  }

  async function registrar(doc: DocumentoDaVendaV1, vendaId?: string): Promise<Result<VendaRegistradaNoAparelho>> {
    if (vendaId && (await ctx.leitor.lerDoCache(entidades.alvo(vendaId)))) {
      return sucesso({ id: vendaId, noServidor: Promise.resolve(sucesso(undefined)), jaRegistrada: true });
    }
    const depositoId = idDaTela(doc['depositoId']) ?? (await opcoes.estoque.depositoPadrao());
    if (!depositoId) return falha(erroApp(SEM_DEPOSITO));
    const origemId = idDaTela(doc['origemId'] ?? doc['eventoId']) ?? '';
    const regraId = idDaTela(doc['regraPrecoId']);

    const [{ referencias, produtosParaBaixa }, depositoDoc, regraDoc, formasDoc, promocoesDocs] = await Promise.all([
      carregarReferencias(doc),
      ctx.leitor.lerDoCache({ colecao: opcoes.colecoes.depositos, id: depositoId }),
      regraId ? ctx.leitor.lerDoCache({ colecao: opcoes.colecoes.regras, id: regraId }) : Promise.resolve(null),
      ctx.leitor.lerDoCache({ colecao: opcoes.colecoes.formas }),
      ctx.leitor.lerColecaoDoCache(opcoes.colecoes.promocoes),
    ]);

    const regraVersao = versaoDe(regraDoc);
    const pagamentosVersao = versaoDe(formasDoc);
    const promocoes = promocoesDocs
      .filter((d) => d.dados['ativo'] === true && d.dados['excluido'] !== true)
      .map((d) => ({ id: d.id, versao: versaoDe(d.dados) }))
      .filter((p): p is { id: string; versao: number } => p.versao !== null)
      .sort((a, b) => a.id.localeCompare(b.id));

    const pdvV2 = ehVendaDoPdvV2(doc);
    const conteudo = pdvV2
      ? conteudoDoPdvV2(doc, referencias)
      : conteudoDaTelaV1(doc, {
          origemId,
          depositoId,
          cancelada: false,
          referencias,
          semConfiguracao: 'MANUAL',
          configDaComissao: comissaoDaRegra(regraDoc),
        });

    const desligados = Array.isArray(doc['descontosDesligados'])
      ? doc['descontosDesligados'].filter((x): x is string => typeof x === 'string')
      : [];
    const vendedorNome = (opcoes.autorNome() || primeiroTexto(doc['criadoPor'])).slice(0, 200);
    const depositoNome = primeiroTexto(doc['depositoNome'], depositoDoc?.['nome']).slice(0, 200);
    const venda: VendaV2 = {
      codigo: (primeiroTexto(doc['codigo']) || ctx.geradorDeId.novoId().slice(0, 8)).slice(0, 12),
      status: 'ativa',
      registradaEm: ctx.relogio.agora(),
      vendedorUid: ctx.uid(),
      vendedorNome,
      appVersao: ctx.appVersao,
      versaoMotor: pdvV2 ? 'checkout@2' : VERSAO_MOTOR_V1,
      canal: CANAL_PDV,
      origemId,
      origemNome: primeiroTexto(doc['origemNome'], doc['eventoNome']).slice(0, 200),
      edicaoId: idDaTela(doc['edicaoId']),
      depositoId,
      depositoNome,
      caixaId: null,
      contextoPreco: {
        regra: regraId && regraVersao ? { id: regraId, versao: regraVersao } : null,
        promocoes,
        pagamentos: pagamentosVersao ? { versao: pagamentosVersao } : null,
      },
      descontosDesligados: desligados,
      clienteId: null,
      documentoFiscal: null,
      ...conteudo,
      cancelamento: null,
      legado: false,
    };
    return registrarVendaV2(deps, venda, produtosParaBaixa, vendaId);
  }

  async function editar(vendaId: string, editada: DocumentoDaVendaV1): Promise<Result<void>> {
    const { referencias, produtosParaBaixa } = await carregarReferencias(editada);
    const versaoEsperada = typeof editada['versaoEsperada'] === 'number' ? (editada['versaoEsperada'] as number) : null;
    const depositoPedido =
      idDaTela(editada['depositoId']) ??
      (editada['origemAlterada'] === true ? await opcoes.estoque.depositoPadrao() : null);
    const depositoDoc = depositoPedido
      ? await ctx.leitor.lerDoCache({ colecao: opcoes.colecoes.depositos, id: depositoPedido })
      : null;

    return editarVendaV2(
      deps,
      vendaId,
      (atual) => {
        const depositoId = depositoPedido ?? atual.depositoId;
        const origemId = idDaTela(editada['origemId'] ?? editada['eventoId']) ?? atual.origemId;
        const origemNome = (primeiroTexto(editada['origemNome'], editada['eventoNome']) || atual.origemNome).slice(
          0,
          200,
        );
        const depositoNome = (
          primeiroTexto(editada['depositoNome'], depositoDoc?.['nome']) || atual.depositoNome
        ).slice(0, 200);
        if (editada['versaoEdicao'] === 2) {
          return {
            ok: true,
            valor: edicaoV2ParaVendaV2(atual, editada, { origemId, origemNome, depositoId, depositoNome }),
          };
        }
        const referenciasDaEdicao: ReferenciasDaTela = {
          categorias: referencias.categorias,
          colecoes: referencias.colecoes,
          produto: (id) => {
            const doCache = referencias.produto?.(id);
            if (doCache) return doCache;
            const antigo = atual.itens.find((i) => i.produtoId === id);
            return antigo ? { versao: antigo.produtoVersao, tipo: antigo.tipoProduto, unidade: antigo.unidade } : null;
          },
        };
        const baseDoc: DocumentoDaVendaV1 = {
          ...editada,
          ...(editada['taxaPagamento'] === undefined ? { taxaPagamento: atual.taxaCentavos / 100 } : {}),
          ...(editada['comissao'] === undefined ? { comissao: atual.comissaoCentavos / 100 } : {}),
        };
        const conteudo = conteudoDaTelaV1(baseDoc, {
          origemId,
          depositoId,
          cancelada: false,
          referencias: referenciasDaEdicao,
          semConfiguracao: 'MANUAL',
        });
        const aud = editada['auditoriaDesconto'] as Dados | null | undefined;
        const manteveDesconto =
          conteudo.descontoCentavos === atual.descontoCentavos &&
          (aud?.['natureza'] === undefined ||
            (atual.legado && aud['foiEditadoManualmente'] !== true && atual.ajustes.some((a) => a.tipo === 'LEGADO')));
        return {
          ok: true,
          valor: {
            ...atual,
            origemId,
            origemNome: (primeiroTexto(editada['origemNome'], editada['eventoNome']) || atual.origemNome).slice(0, 200),
            depositoId,
            depositoNome: (primeiroTexto(editada['depositoNome']) || atual.depositoNome).slice(0, 200),
            ...conteudo,
            ajustes: manteveDesconto ? [...atual.ajustes] : conteudo.ajustes,
            comissoes: editada['comissao'] === undefined ? [...atual.comissoes] : conteudo.comissoes,
            comissaoCentavos: editada['comissao'] === undefined ? atual.comissaoCentavos : conteudo.comissaoCentavos,
          },
        };
      },
      { produtos: produtosParaBaixa, versaoEsperada },
    );
  }

  const consultaPaginada = criarFonteDeHistoricoPaginadoV2({
    leitor: ctx.leitor,
    chaveCustosDosProdutos: opcoes.colecoes.custosDosProdutos,
    veCusto,
  });

  // `existe`: a venda está no banco? Lida depois de os envios do aparelho terminarem (F11-T03, AF-03).
  const existe = async (id: string) => (await ctx.leitor.lerDocumento(entidades.alvo(id))) !== null;
  const cancelar = (vendaId: string, motivo = '') => cancelarVendaV2(deps, vendaId, motivo);
  return { vendas: { ouvirParaTelaV1, existe }, consultaPaginada, casosDeUso: { registrar, editar, cancelar } };
}

export type RepositoriosDeVendasV2 = ReturnType<typeof criarRepositoriosDeVendasV2>;
