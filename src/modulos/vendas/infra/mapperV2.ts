// Mapper v2 das vendas (F6-T02.e; D-13, D-52, D-55, D-64, D-75; plano §5.2): converte `VendaV2` ↔ documento
// gravado em `Lojas/{l}/Vendas/{id}` (sem os metadados, que a base v2 gerencia).
import { horaDoServidor, type Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import type { VendaV2 } from '../dominio/vendaV2';
import { instanteGravado } from './documentoGravado';

export interface OpcoesDoDocumentoV2 {
  /** No cancelamento, `cancelamento.em` precisa ser o horário do servidor (`v.cancelamento.em == request.time`). */
  readonly cancelamentoNoServidor?: boolean;
}

const CAMPOS_DE_NEGOCIO: readonly (keyof VendaV2)[] = [
  'codigo',
  'status',
  'registradaEm',
  'vendedorUid',
  'vendedorNome',
  'appVersao',
  'versaoMotor',
  'canal',
  'origemId',
  'origemNome',
  'edicaoId',
  'depositoId',
  'depositoNome',
  'caixaId',
  'pagamentos',
  'contextoPreco',
  'descontosDesligados',
  'clienteId',
  'documentoFiscal',
  'itens',
  'ajustes',
  'comissoes',
  'subtotalCentavos',
  'descontoCentavos',
  'totalCentavos',
  'taxaCentavos',
  'comissaoCentavos',
  'liquidoCentavos',
  'itensQtd',
  'estoqueAplicado',
  'categoriaIds',
  'colecaoIds',
  'semCategoria',
  'semColecao',
  'observacoes',
  'cancelamento',
  'legado',
];

/** `VendaV2` → os campos de negócio para criar ou comparar numa edição em `Lojas/{l}/Vendas`. */
export function vendaParaDocumentoV2(venda: VendaV2, opcoes: OpcoesDoDocumentoV2 = {}): Dados {
  const cancelamento = venda.cancelamento
    ? {
        em: opcoes.cancelamentoNoServidor ? horaDoServidor() : venda.cancelamento.em,
        porUid: venda.cancelamento.porUid,
        motivo: venda.cancelamento.motivo,
      }
    : null;
  return {
    codigo: venda.codigo,
    status: venda.status,
    registradaEm: venda.registradaEm,
    vendedorUid: venda.vendedorUid,
    vendedorNome: venda.vendedorNome,
    appVersao: venda.appVersao,
    versaoMotor: venda.versaoMotor,
    canal: venda.canal,
    origemId: venda.origemId,
    origemNome: venda.origemNome,
    edicaoId: venda.edicaoId,
    depositoId: venda.depositoId,
    depositoNome: venda.depositoNome,
    caixaId: venda.caixaId,
    pagamentos: venda.pagamentos,
    contextoPreco: venda.contextoPreco,
    descontosDesligados: venda.descontosDesligados,
    clienteId: venda.clienteId,
    documentoFiscal: venda.documentoFiscal,
    itens: venda.itens,
    ajustes: venda.ajustes,
    comissoes: venda.comissoes,
    subtotalCentavos: venda.subtotalCentavos,
    descontoCentavos: venda.descontoCentavos,
    totalCentavos: venda.totalCentavos,
    taxaCentavos: venda.taxaCentavos,
    comissaoCentavos: venda.comissaoCentavos,
    liquidoCentavos: venda.liquidoCentavos,
    itensQtd: venda.itensQtd,
    estoqueAplicado: venda.estoqueAplicado,
    categoriaIds: venda.categoriaIds,
    colecaoIds: venda.colecaoIds,
    semCategoria: venda.semCategoria,
    semColecao: venda.semColecao,
    observacoes: venda.observacoes,
    cancelamento,
    legado: venda.legado,
  };
}

/** Documento lido do Firestore (ou do banco em memória) → `VendaV2`, com instantes em `Date`. */
export function vendaDeDocumentoV2(dados: Dados): VendaV2 {
  const cancelamento = dados['cancelamento'] as
    { readonly em?: unknown; readonly porUid?: string; readonly motivo?: string } | null | undefined;
  return {
    codigo: String(dados['codigo'] ?? ''),
    status: String(dados['status'] ?? 'ativa'),
    registradaEm: instanteGravado(dados['registradaEm']) ?? new Date(0),
    vendedorUid: String(dados['vendedorUid'] ?? ''),
    vendedorNome: String(dados['vendedorNome'] ?? ''),
    appVersao: (dados['appVersao'] as string | null | undefined) ?? null,
    versaoMotor: String(dados['versaoMotor'] ?? 'checkout@1'),
    canal: String(dados['canal'] ?? 'pdv'),
    origemId: String(dados['origemId'] ?? ''),
    origemNome: String(dados['origemNome'] ?? ''),
    edicaoId: (dados['edicaoId'] as string | null | undefined) ?? null,
    depositoId: String(dados['depositoId'] ?? ''),
    depositoNome: String(dados['depositoNome'] ?? ''),
    caixaId: (dados['caixaId'] as null | undefined) ?? null,
    pagamentos: (dados['pagamentos'] as VendaV2['pagamentos'] | undefined) ?? [],
    contextoPreco: (dados['contextoPreco'] as VendaV2['contextoPreco'] | undefined) ?? null,
    descontosDesligados: (dados['descontosDesligados'] as readonly string[] | undefined) ?? [],
    clienteId: null,
    documentoFiscal: null,
    itens: (dados['itens'] as VendaV2['itens'] | undefined) ?? [],
    ajustes: (dados['ajustes'] as VendaV2['ajustes'] | undefined) ?? [],
    comissoes: (dados['comissoes'] as VendaV2['comissoes'] | undefined) ?? [],
    subtotalCentavos: Number(dados['subtotalCentavos']) || 0,
    descontoCentavos: Number(dados['descontoCentavos']) || 0,
    totalCentavos: Number(dados['totalCentavos']) || 0,
    taxaCentavos: Number(dados['taxaCentavos']) || 0,
    comissaoCentavos: Number(dados['comissaoCentavos']) || 0,
    liquidoCentavos: Number(dados['liquidoCentavos']) || 0,
    itensQtd: Number(dados['itensQtd']) || 0,
    estoqueAplicado: (dados['estoqueAplicado'] as VendaV2['estoqueAplicado'] | undefined) ?? [],
    categoriaIds: (dados['categoriaIds'] as readonly string[] | undefined) ?? [],
    colecaoIds: (dados['colecaoIds'] as readonly string[] | undefined) ?? [],
    semCategoria: Boolean(dados['semCategoria']),
    semColecao: Boolean(dados['semColecao']),
    observacoes: String(dados['observacoes'] ?? ''),
    cancelamento: cancelamento
      ? {
          em: instanteGravado(cancelamento.em) ?? new Date(0),
          porUid: String(cancelamento.porUid ?? ''),
          motivo: String(cancelamento.motivo ?? ''),
        }
      : null,
    legado: Boolean(dados['legado']),
  };
}

function iguaisNoDocumento(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  const ia = instanteGravado(a);
  const ib = instanteGravado(b);
  if (ia && ib) return ia.getTime() === ib.getTime();
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    return (
      Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => iguaisNoDocumento(v, b[i]))
    );
  }
  const oa = a as Record<string, unknown>;
  const ob = b as Record<string, unknown>;
  const chaves = Object.keys(oa);
  return chaves.length === Object.keys(ob).length && chaves.every((k) => k in ob && iguaisNoDocumento(oa[k], ob[k]));
}

/** Só os campos de negócio que mudaram entre o documento lido e o novo (escrita parcial e sem tocar imutáveis). */
export function camposAlteradosDaVendaV2(anterior: Dados, novo: Dados): Dados {
  const mudancas: Record<string, unknown> = {};
  for (const campo of CAMPOS_DE_NEGOCIO) {
    if (!iguaisNoDocumento(anterior[campo], novo[campo])) mudancas[campo] = novo[campo];
  }
  return mudancas;
}
