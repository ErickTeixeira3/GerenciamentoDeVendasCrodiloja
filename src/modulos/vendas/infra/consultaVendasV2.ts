// Consulta paginada por cursor e contagem de vendas v2 usando os índices do §5.4 (F9-T02; D-29, D-68).
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { limitesDoDiaLocal } from '@plataforma/dominio/datas';
import type { DocumentoLido, FiltroDeLeitura, Leitor } from '@plataforma/infra/leitura';
import type {
  FiltroDeConsultaDeVendas,
  FonteDeHistoricoPaginado,
  PaginaDeVendas,
  VendaListadaTela,
} from '../aplicacao/consultaHistorico';
import { SEM_CATEGORIA, SEM_COLECAO, TODAS_AS_ORIGENS } from '../dominio/filtroDeVendasV1';
import { filtrarVendasGravadas, type VendaDoHistorico } from '../dominio/historicoV2';
import { CUSTOS_DAS_VENDAS, VENDAS } from '../colecoes';
import { custoDoItemV2, enriquecerVendaParaHistorico, instanteGravado } from './vendaParaTelaV1';

export const TAMANHO_PAGINA_VENDAS = 25;

interface CursorDeConsulta {
  readonly fbCursor: unknown | null;
  readonly buffer: readonly VendaListadaTela[];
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
  readonly chaveCustosDosProdutos: string;
  readonly veCusto: boolean;
}): FonteDeHistoricoPaginado {
  const { leitor, chaveCustosDosProdutos, veCusto } = opcoes;
  const cacheCustosVendas = new Map<string, Dados | null>();

  async function carregarCustosDosProdutos(): Promise<Map<string, Dados>> {
    if (!veCusto) return new Map();
    const docs = await leitor.lerColecaoDoCache(chaveCustosDosProdutos);
    if (docs.length > 0) return new Map(docs.map((d) => [d.id, d.dados]));
    const doServidor = await leitor.consultarColecao(chaveCustosDosProdutos, []);
    return new Map(doServidor.map((d) => [d.id, d.dados]));
  }

  async function carregarCustosDasVendas(ids: readonly string[]): Promise<void> {
    if (!veCusto || ids.length === 0) return;
    const faltantes = ids.filter((id) => !cacheCustosVendas.has(id));
    if (faltantes.length === 0) return;
    const lidos = await Promise.all(
      faltantes.map(async (id) => {
        const dados = await leitor.lerDocumento({ colecao: CUSTOS_DAS_VENDAS, id }).catch(() => null);
        return [id, dados] as const;
      }),
    );
    for (const [id, dados] of lidos) cacheCustosVendas.set(id, dados);
  }

  async function enriquecer(docs: readonly DocumentoLido[], incluirCusto: boolean): Promise<VendaListadaTela[]> {
    if (docs.length === 0) return [];
    const custosProdutos = incluirCusto ? await carregarCustosDosProdutos() : new Map<string, Dados>();
    if (incluirCusto) await carregarCustosDasVendas(docs.map((d) => d.id));
    return docs.map((d) => {
      const em = instanteGravado(d.dados['registradaEm']) ?? undefined;
      const custoDaVenda = incluirCusto ? (cacheCustosVendas.get(d.id) ?? null) : null;
      const obj = enriquecerVendaParaHistorico(d.id, d.dados, (item) =>
        incluirCusto ? custoDoItemV2(item, custoDaVenda, custosProdutos.get(String(item['produtoId'] ?? '')), em) : 0,
      );
      return obj as VendaListadaTela;
    });
  }

  const filtrarLocal = (vendas: readonly VendaListadaTela[], filtro: FiltroDeConsultaDeVendas): VendaListadaTela[] =>
    filtrarVendasGravadas(vendas as unknown as readonly (VendaDoHistorico & VendaListadaTela)[], {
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
        : { fbCursor: null, buffer: [] as readonly VendaListadaTela[], fimServidor: false };
      const acumuladas: VendaListadaTela[] = [...estadoInicial.buffer];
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

    async contar(filtro): Promise<number> {
      const { filtros, precisaFiltroLocal } = escolherFiltrosServidor(filtro);
      if (!precisaFiltroLocal) return leitor.contarColecao(VENDAS, filtros);
      const docs = await leitor.consultarColecao(VENDAS, filtros, { campo: 'registradaEm', direcao: 'desc' });
      const enriquecidas = await enriquecer(docs, false);
      return filtrarLocal(enriquecidas, filtro).length;
    },

    async listarParaCalculo(filtro, { veCusto: incluirCusto }): Promise<readonly VendaListadaTela[]> {
      const { filtros, precisaFiltroLocal } = escolherFiltrosServidor(filtro);
      const docs = await leitor.consultarColecao(VENDAS, filtros, { campo: 'registradaEm', direcao: 'desc' });
      const enriquecidas = await enriquecer(docs, incluirCusto);
      return precisaFiltroLocal ? filtrarLocal(enriquecidas, filtro) : enriquecidas;
    },
  };
}
