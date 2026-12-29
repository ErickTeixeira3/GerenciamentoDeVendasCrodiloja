// Consulta paginada por cursor e contagem de vendas v2 usando os índices do §5.4 (F9-T02; D-29, D-68). Desde a
// F13-T06 (AF-25), entrega a `VendaListada` (a venda v2 com o custo de cada item), e não o formato da tela de hoje.
// Desde a F14-T07.a (D-104), os custos dos produtos vêm do catálogo, pela porta (`custosDosProdutos`).
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { limitesDoDiaLocal } from '@plataforma/dominio/datas';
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

interface CursorDeConsulta {
  readonly fbCursor: unknown | null;
  readonly buffer: readonly VendaListada[];
  readonly fimServidor: boolean;
}

const ehCursorDeConsulta = (valor: unknown): valor is CursorDeConsulta =>
  typeof valor === 'object' && valor !== null && 'fbCursor' in valor && 'buffer' in valor && 'fimServidor' in valor;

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

  const filtrarLocal = (vendas: readonly VendaListada[], filtro: FiltroDeConsultaDeVendas): VendaListada[] =>
    filtrarVendasGravadas(vendas, {
      origemId: filtro.origemId,
      inicio: filtro.inicio,
      fim: filtro.fim,
      categorias: filtro.categorias,
      colecoes: filtro.colecoes,
      ...(filtro.validos ? { validos: filtro.validos } : {}),
    });

  return {
    async buscarPagina(filtro, opts = {}): Promise<PaginaDeVendas> {
      const limite = opts.limite ?? TAMANHO_PAGINA_VENDAS;
      const { filtros, precisaFiltroLocal } = escolherFiltrosServidor(filtro);
      const ordem = { campo: 'registradaEm', direcao: 'desc' } as const;

      if (!precisaFiltroLocal) {
        const pag = await leitor.consultarColecaoPaginada(VENDAS, {
          filtros,
          ordem,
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
        : { fbCursor: null, buffer: [] as readonly VendaListada[], fimServidor: false };
      const acumuladas: VendaListada[] = [...estadoInicial.buffer];
      let fbCursor = estadoInicial.fbCursor;
      let fimServidor = estadoInicial.fimServidor;

      while (acumuladas.length < limite && !fimServidor) {
        const pag = await leitor.consultarColecaoPaginada(VENDAS, {
          filtros,
          ordem,
          limite: Math.max(limite, 50),
          cursor: fbCursor,
        });
        const enriquecidas = await enriquecer(pag.documentos, veCusto);
        acumuladas.push(...filtrarLocal(enriquecidas, filtro));
        fbCursor = pag.proximoCursor;
        fimServidor = !pag.temMais;
      }

      const pagina = acumuladas.slice(0, limite);
      const restante = acumuladas.slice(limite);
      const temMais = restante.length > 0 || !fimServidor;
      const proximoCursor: CursorDeConsulta | null = temMais ? { fbCursor, buffer: restante, fimServidor } : null;
      return { vendas: pagina, proximoCursor, temMais };
    },

    ouvirPrimeiraPagina(filtro, aoMudar, aoFalhar) {
      const { filtros, precisaFiltroLocal } = escolherFiltrosServidor(filtro);
      if (precisaFiltroLocal) return null;
      // O enriquecimento é assíncrono: só o do último retrato chega à tela.
      let ultimo = 0;
      return leitor.ouvirPagina(
        VENDAS,
        { filtros, ordem: { campo: 'registradaEm', direcao: 'desc' }, limite: TAMANHO_PAGINA_VENDAS },
        (pag) => {
          const id = ++ultimo;
          void enriquecer(pag.documentos, veCusto).then(
            (vendas) => {
              if (id === ultimo) aoMudar({ vendas, proximoCursor: pag.proximoCursor, temMais: pag.temMais });
            },
            (erro: unknown) => {
              if (id === ultimo) aoFalhar(erro);
            },
          );
        },
        aoFalhar,
      );
    },

    async contar(filtro): Promise<number> {
      const { filtros, precisaFiltroLocal } = escolherFiltrosServidor(filtro);
      if (!precisaFiltroLocal) return leitor.contarColecao(VENDAS, filtros);
      const docs = await leitor.consultarColecao(VENDAS, filtros, { campo: 'registradaEm', direcao: 'desc' });
      const enriquecidas = await enriquecer(docs, false);
      return filtrarLocal(enriquecidas, filtro).length;
    },

    async listarParaCalculo(filtro, { veCusto: incluirCusto }): Promise<readonly VendaListada[]> {
      const { filtros, precisaFiltroLocal } = escolherFiltrosServidor(filtro);
      const docs = await leitor.consultarColecao(VENDAS, filtros, { campo: 'registradaEm', direcao: 'desc' });
      const enriquecidas = await enriquecer(docs, incluirCusto);
      return precisaFiltroLocal ? filtrarLocal(enriquecidas, filtro) : enriquecidas;
    },
  };
}
