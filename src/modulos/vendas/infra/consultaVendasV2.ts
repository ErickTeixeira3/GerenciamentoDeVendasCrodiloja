// Consulta paginada por cursor e contagem de vendas v2 usando os índices do §5.4 (F9-T02; D-29, D-68). Desde a
// F13-T06 (AF-25), entrega a `VendaListada` (a venda v2 com o custo de cada item), e não o formato da tela de hoje.
// Desde a F14-T07.a (D-104), os custos dos produtos vêm do catálogo, pela porta (`custosDosProdutos`).
// Desde a F15-T05.c (AF-63), os filtros que o banco não resolve sozinho (origem com categoria, "Sem categoria"…) ouvem as
// vendas do período e filtram no aparelho: a lista e os indicadores saem das mesmas vendas, lidas uma vez, e uma venda
// noutro aparelho custa a leitura dela. O custo gravado só é lido para as vendas que a tela mostra ou soma.
import { criarRetratosOuvidos } from '@plataforma/aplicacao/retratosOuvidos';
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { limitesDoDiaLocal } from '@plataforma/dominio/datas';
import { erroApp } from '@plataforma/dominio/erros';
import type { DocumentoLido, FiltroDeLeitura, Leitor } from '@plataforma/infra/leitura';
import type { CustosDoProduto } from '../aplicacao/outrosModulos';
import type {
  FiltroDeConsultaDeVendas,
  FonteDeHistoricoPaginado,
  PaginaDeVendas,
} from '../aplicacao/consultaHistorico';
import { SEM_CATEGORIA, SEM_COLECAO, TODAS_AS_ORIGENS } from '../dominio/filtroDeVendasV1';
import { filtrarVendasGravadas, type VendaListada } from '../dominio/historicoV2';
import { CUSTOS_DAS_VENDAS, VENDAS } from '../colecoes';
import { instanteGravado } from './documentoGravado';
import { custoDoItemV2, enriquecerVendaParaHistorico } from './vendaDoHistorico';

export const TAMANHO_PAGINA_VENDAS = 25;

/** Quanto o cálculo espera as vendas do período ouvido antes de as consultar (o prazo do SDK para se dar sem rede). */
export const ESPERA_DO_PERIODO_MS = 10_000;

const MAIS_NOVAS_PRIMEIRO = { campo: 'registradaEm', direcao: 'desc' } as const;

/** O cursor de uma página filtrada no aparelho: onde a consulta parou e as vendas do filtro ainda não mostradas. */
interface CursorDeConsulta {
  readonly fbCursor: unknown | null;
  readonly restantes: readonly DocumentoLido[];
  readonly fimServidor: boolean;
}

const ehCursorDeConsulta = (valor: unknown): valor is CursorDeConsulta =>
  typeof valor === 'object' && valor !== null && 'fbCursor' in valor && 'restantes' in valor && 'fimServidor' in valor;

function escolherFiltrosServidor(filtro: FiltroDeConsultaDeVendas): {
  readonly filtros: FiltroDeLeitura[];
  readonly precisaFiltroLocal: boolean;
} {
  const filtros: FiltroDeLeitura[] = [{ campo: 'status', op: '==', valor: 'ativa' }];
  if (filtro.inicio) {
    filtros.push({ campo: 'registradaEm', op: '>=', valor: limitesDoDiaLocal(filtro.inicio).inicio });
  }
  if (filtro.fim) {
    filtros.push({ campo: 'registradaEm', op: '<=', valor: limitesDoDiaLocal(filtro.fim).fim });
  }
  const temOrigem = filtro.origemId !== TODAS_AS_ORIGENS;
  const temCats = filtro.categorias.length > 0;
  const temCols = filtro.colecoes.length > 0;
  // A consulta por edição (E-25, F14-T06) usa o índice `edicaoId`, `status` e `registradaEm` (§5.4); o resto do
  // filtro fica no aparelho.
  if (filtro.edicaoId) {
    filtros.push({ campo: 'edicaoId', op: '==', valor: filtro.edicaoId });
    return { filtros, precisaFiltroLocal: temOrigem || temCats || temCols };
  }
  const catsIndexaveis = temCats && !filtro.categorias.includes(SEM_CATEGORIA) && filtro.categorias.length <= 10;
  const colsIndexaveis = temCols && !filtro.colecoes.includes(SEM_COLECAO) && filtro.colecoes.length <= 10;

  if (temOrigem && !temCats && !temCols) {
    filtros.push({ campo: 'origemId', op: '==', valor: filtro.origemId });
    return { filtros, precisaFiltroLocal: false };
  }
  if (catsIndexaveis && !temOrigem && !temCols) {
    filtros.push({ campo: 'categoriaIds', op: 'array-contains-any', valor: [...filtro.categorias] });
    return { filtros, precisaFiltroLocal: false };
  }
  if (colsIndexaveis && !temOrigem && !temCats) {
    filtros.push({ campo: 'colecaoIds', op: 'array-contains-any', valor: [...filtro.colecoes] });
    return { filtros, precisaFiltroLocal: false };
  }
  if (!temOrigem && !temCats && !temCols) {
    return { filtros, precisaFiltroLocal: false };
  }

  if (temOrigem) filtros.push({ campo: 'origemId', op: '==', valor: filtro.origemId });
  else if (catsIndexaveis) {
    filtros.push({ campo: 'categoriaIds', op: 'array-contains-any', valor: [...filtro.categorias] });
  } else if (colsIndexaveis) {
    filtros.push({ campo: 'colecaoIds', op: 'array-contains-any', valor: [...filtro.colecoes] });
  }
  return { filtros, precisaFiltroLocal: true };
}

export function criarFonteDeHistoricoPaginadoV2(opcoes: {
  readonly leitor: Leitor;
  /** Os custos dos produtos, do catálogo (`CatalogoParaAVenda.custosDosProdutos`, D-104). */
  readonly custosDosProdutos: () => Promise<ReadonlyMap<string, CustosDoProduto>>;
  readonly veCusto: boolean;
}): FonteDeHistoricoPaginado {
  const { leitor, veCusto } = opcoes;
  const cacheCustosVendas = new Map<string, Dados | null>();
  // As vendas dos períodos ouvidos com filtro no aparelho, pelo filtro do servidor.
  const periodos = criarRetratosOuvidos<readonly DocumentoLido[]>();
  const chaveDoPeriodo = (filtros: readonly FiltroDeLeitura[]) => JSON.stringify(filtros);

  const carregarCustosDosProdutos = async (): Promise<ReadonlyMap<string, CustosDoProduto>> =>
    veCusto ? opcoes.custosDosProdutos() : new Map();

  async function carregarCustosDasVendas(ids: readonly string[]): Promise<void> {
    if (!veCusto || ids.length === 0) return;
    const faltantes = ids.filter((id) => !cacheCustosVendas.has(id));
    if (faltantes.length === 0) return;
    // A leitura que falha (sem rede e fora do cache, por exemplo) sobe com o motivo e não fica guardada: antes, virava
    // "sem custo gravado", e o lucro saía pelo custo do produto, sem aviso (F14-T05, AF-51).
    const lidos = await Promise.all(
      faltantes.map(async (id) => [id, await leitor.lerDocumento({ colecao: CUSTOS_DAS_VENDAS, id })] as const),
    );
    for (const [id, dados] of lidos) cacheCustosVendas.set(id, dados);
  }

  async function enriquecer(docs: readonly DocumentoLido[], incluirCusto: boolean): Promise<VendaListada[]> {
    if (docs.length === 0) return [];
    const custosProdutos = incluirCusto ? await carregarCustosDosProdutos() : new Map<string, CustosDoProduto>();
    // O custo gravado (`VendasCustos`) só existe nas vendas migradas (`legado`): as v2 usam o histórico de custos do
    // produto, e ler o documento que não existe também é cobrado (F14-T04.c, AF-50).
    if (incluirCusto) await carregarCustosDasVendas(docs.filter((d) => d.dados['legado'] === true).map((d) => d.id));
    return docs.map((d) => {
      const em = instanteGravado(d.dados['registradaEm']) ?? undefined;
      const custoDaVenda = incluirCusto ? (cacheCustosVendas.get(d.id) ?? null) : null;
      return enriquecerVendaParaHistorico(d.id, d.dados, (item) =>
        incluirCusto ? custoDoItemV2(item, custoDaVenda, custosProdutos.get(String(item['produtoId'] ?? '')), em) : 0,
      );
    });
  }

  /** Os documentos que passam no filtro da tela, sem ler custo nenhum. */
  function filtrarNoAparelho(docs: readonly DocumentoLido[], filtro: FiltroDeConsultaDeVendas): DocumentoLido[] {
    const vendas = filtrarVendasGravadas(
      docs.map((d) => enriquecerVendaParaHistorico(d.id, d.dados, () => 0)),
      {
        origemId: filtro.origemId,
        inicio: filtro.inicio,
        fim: filtro.fim,
        categorias: filtro.categorias,
        colecoes: filtro.colecoes,
        ...(filtro.validos ? { validos: filtro.validos } : {}),
      },
    );
    const ids = new Set(vendas.map((v) => v.id));
    return docs.filter((d) => ids.has(d.id));
  }

  /** A página a partir das vendas já filtradas no aparelho; as que sobram vão no cursor. */
  async function paginaDoAparelho(
    docs: readonly DocumentoLido[],
    limite: number,
    fim: Pick<CursorDeConsulta, 'fbCursor' | 'fimServidor'>,
  ): Promise<PaginaDeVendas> {
    const restantes = docs.slice(limite);
    const temMais = restantes.length > 0 || !fim.fimServidor;
    const proximoCursor: CursorDeConsulta | null = temMais ? { ...fim, restantes } : null;
    return { vendas: await enriquecer(docs.slice(0, limite), veCusto), proximoCursor, temMais };
  }

  /** Todas as vendas do filtro: as do período ouvido, se ele está aberto, ou as da consulta. */
  async function documentosDoFiltro(
    filtro: FiltroDeConsultaDeVendas,
    doAparelho = false,
  ): Promise<readonly DocumentoLido[]> {
    const { filtros, precisaFiltroLocal } = escolherFiltrosServidor(filtro);
    if (!precisaFiltroLocal) return leitor.consultarColecao(VENDAS, filtros, MAIS_NOVAS_PRIMEIRO);
    const ouvido = await periodos.ler(chaveDoPeriodo(filtros), { esperaMs: ESPERA_DO_PERIODO_MS, doAparelho });
    if (ouvido && !ouvido.sincronizado && ouvido.valor.length === 0) throw erroApp('rede.indisponivel');
    const docs = ouvido?.valor ?? (await leitor.consultarColecao(VENDAS, filtros, MAIS_NOVAS_PRIMEIRO));
    return filtrarNoAparelho(docs, filtro);
  }

  return {
    async buscarPagina(filtro, opts = {}): Promise<PaginaDeVendas> {
      const limite = opts.limite ?? TAMANHO_PAGINA_VENDAS;
      const { filtros, precisaFiltroLocal } = escolherFiltrosServidor(filtro);

      if (!precisaFiltroLocal) {
        const pag = await leitor.consultarColecaoPaginada(VENDAS, {
          filtros,
          ordem: MAIS_NOVAS_PRIMEIRO,
          limite,
          cursor: opts.cursor ?? null,
        });
        return {
          vendas: await enriquecer(pag.documentos, veCusto),
          proximoCursor: pag.proximoCursor,
          temMais: pag.temMais,
        };
      }

      const estadoInicial = ehCursorDeConsulta(opts.cursor)
        ? opts.cursor
        : { fbCursor: null, restantes: [] as readonly DocumentoLido[], fimServidor: false };
      const acumulados: DocumentoLido[] = [...estadoInicial.restantes];
      let { fbCursor, fimServidor } = estadoInicial;

      while (acumulados.length < limite && !fimServidor) {
        const pag = await leitor.consultarColecaoPaginada(VENDAS, {
          filtros,
          ordem: MAIS_NOVAS_PRIMEIRO,
          limite: Math.max(limite, 50),
          cursor: fbCursor,
        });
        acumulados.push(...filtrarNoAparelho(pag.documentos, filtro));
        fbCursor = pag.proximoCursor;
        fimServidor = !pag.temMais;
      }
      return paginaDoAparelho(acumulados, limite, { fbCursor, fimServidor });
    },

    ouvirPrimeiraPagina(filtro, aoMudar, aoFalhar) {
      const { filtros, precisaFiltroLocal } = escolherFiltrosServidor(filtro);
      // O enriquecimento é assíncrono: só o do último retrato chega à tela.
      let ultimo = 0;
      const mostrar = (montar: () => Promise<PaginaDeVendas>, semVendas: boolean, sincronizado: boolean) => {
        const id = ++ultimo;
        // O vazio que não veio do servidor é a falta de rede, e não "nenhuma venda" (AF-62).
        if (semVendas && !sincronizado) return aoFalhar(erroApp('rede.indisponivel'));
        montar().then(
          (pagina) => {
            if (id === ultimo) aoMudar(pagina);
          },
          (erro: unknown) => {
            if (id === ultimo) aoFalhar(erro);
          },
        );
      };

      if (!precisaFiltroLocal) {
        return leitor.ouvirPagina(
          VENDAS,
          { filtros, ordem: MAIS_NOVAS_PRIMEIRO, limite: TAMANHO_PAGINA_VENDAS },
          ({ documentos, proximoCursor, temMais }, sincronizado) =>
            mostrar(
              async () => ({ vendas: await enriquecer(documentos, veCusto), proximoCursor, temMais }),
              documentos.length === 0,
              sincronizado,
            ),
          aoFalhar,
        );
      }

      const periodo = periodos.abrir(chaveDoPeriodo(filtros));
      const parar = leitor.ouvirFiltrosComSincronia(
        VENDAS,
        filtros,
        (documentos, sincronizado) => {
          periodo.entregar(documentos, sincronizado);
          mostrar(
            async () => ({
              ...(await paginaDoAparelho(filtrarNoAparelho(documentos, filtro), TAMANHO_PAGINA_VENDAS, {
                fbCursor: null,
                fimServidor: true,
              })),
              doPeriodoOuvido: true,
            }),
            documentos.length === 0,
            sincronizado,
          );
        },
        aoFalhar,
        MAIS_NOVAS_PRIMEIRO,
      );
      return () => {
        periodo.fechar();
        parar();
      };
    },

    async contar(filtro): Promise<number> {
      const { filtros, precisaFiltroLocal } = escolherFiltrosServidor(filtro);
      return precisaFiltroLocal ? (await documentosDoFiltro(filtro)).length : leitor.contarColecao(VENDAS, filtros);
    },

    listarParaCalculo: async (filtro, { veCusto: incluirCusto, doAparelho = false }) =>
      enriquecer(await documentosDoFiltro(filtro, doAparelho), incluirCusto),
  };
}
