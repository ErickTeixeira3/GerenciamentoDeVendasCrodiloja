// Recálculo dos contadores e resumos (F6-T04; plano §5.1, §5.3 invariantes 2 e 7; D-43, D-59, D-68, D-74): o valor
// que `Estoques`, `Uso` e `Resumos` deveriam ter, a partir dos dados v2. Funções puras sobre um instantâneo. A M016
// cria os contadores por aqui, o `audit:invariantes` confere os gravados e o `audit:recalcular` os corrige.
//
// Semântica:
// - venda excluída (só os dados de teste, M014) não conta em nada;
// - `Uso/{AAAA-MM}.vendas`: as vendas registradas no mês, ativas ou canceladas, no fuso da loja;
// - `Resumos/{dia}`: a regra do resumo do dia é a do módulo relatorios (`resumoDoDia.ts`, F6-T10.b), a mesma do
//   contribuidor do lote de venda: a M016, o `audit:invariantes` e o app somam as vendas do mesmo jeito.
import { mesNoFuso } from '@plataforma/dominio/datas';
import {
  diaDoResumo,
  resumoVazio as resumoVazioDoDominio,
  somarVendaNoResumo,
  type ResumoDoDia,
  type VendaParaResumo,
} from '@modulos/relatorios/dominio/resumoDoDia';
import { caminhosDaEmpresa } from '../../modelo/caminhosV2';
import { Instante, type Documento } from '../../migrations/lib/valores';
import { filhos, type Instantaneo } from './instantaneo';

const ativo = (d: Documento): boolean => d['excluido'] !== true;
const n = (v: unknown): number => (typeof v === 'number' ? v : 0);

export interface LojaDaEmpresa {
  readonly id: string;
  readonly fusoHorario: string;
  readonly situacao: string;
}

export function lojasDaEmpresa(instantaneo: Instantaneo, empresaId: string): LojaDaEmpresa[] {
  const { v2 } = caminhosDaEmpresa(empresaId, 'x');
  return filhos(instantaneo, v2.colecao('empresa/Lojas')).map((l) => ({
    id: l.id,
    fusoHorario: String((l.dados['localizacao'] as Documento | undefined)?.['fusoHorario'] ?? 'America/Sao_Paulo'),
    situacao: String(l.dados['situacao'] ?? ''),
  }));
}

const instanteDe = (v: unknown): Date | null => (v instanceof Instante ? v.toDate() : null);

/** `Uso/atual`: os itens ativos (não excluídos) de cada cadastro com limite (D-59). */
export function calcularUsoAtual(instantaneo: Instantaneo, empresaId: string): Documento {
  const { v2 } = caminhosDaEmpresa(empresaId, 'x');
  const contar = (chave: string, filtro: (d: Documento) => boolean = () => true) =>
    filhos(instantaneo, v2.colecao(chave)).filter((d) => ativo(d.dados) && filtro(d.dados)).length;
  return {
    lojas: contar('empresa/Lojas', (d) => d['situacao'] !== 'encerrada'),
    produtos: contar('empresa/Produtos'),
    depositos: contar('empresa/Depositos'),
    membros: contar('empresa/Membros', (d) => d['ativo'] === true),
    fotos: contar('empresa/FotosProdutos'),
  };
}

/** `Uso/{AAAA-MM}.vendas` de todas as lojas, cada venda no fuso da sua loja. */
export function calcularUsoDosMeses(instantaneo: Instantaneo, empresaId: string): Map<string, number> {
  const meses = new Map<string, number>();
  for (const loja of lojasDaEmpresa(instantaneo, empresaId)) {
    const { v2 } = caminhosDaEmpresa(empresaId, loja.id);
    for (const v of filhos(instantaneo, v2.colecao('loja/Vendas'))) {
      const em = instanteDe(v.dados['registradaEm']);
      if (!ativo(v.dados) || !em) continue;
      const mes = mesNoFuso(em, loja.fusoHorario);
      meses.set(mes, (meses.get(mes) ?? 0) + 1);
    }
  }
  return meses;
}

/** A venda v2 do instantâneo como o domínio do resumo a lê (`registradaEm` como `Date`). */
function vendaParaResumo(v: Documento, registradaEm: Date): VendaParaResumo {
  const texto = (x: unknown) => (typeof x === 'string' ? x : '');
  const itens = (v['itens'] as Documento[] | undefined) ?? [];
  return {
    status: texto(v['status']),
    registradaEm,
    vendedorUid: texto(v['vendedorUid']),
    origemId: texto(v['origemId']),
    edicaoId: typeof v['edicaoId'] === 'string' ? v['edicaoId'] : null,
    pagamentos: ((v['pagamentos'] as Documento[] | undefined) ?? []).map((p) => ({ forma: texto(p['forma']) })),
    itens: itens.map((i) => ({
      categoriaId: typeof i['categoriaId'] === 'string' ? i['categoriaId'] : null,
      colecaoId: typeof i['colecaoId'] === 'string' ? i['colecaoId'] : null,
      quantidade: n(i['quantidade']),
      precoTabelaCentavos: n(i['precoTabelaCentavos']),
      subtotalCentavos: n(i['subtotalCentavos']),
      totalCentavos: n(i['totalCentavos']),
    })),
    subtotalCentavos: n(v['subtotalCentavos']),
    descontoCentavos: n(v['descontoCentavos']),
    totalCentavos: n(v['totalCentavos']),
    taxaCentavos: n(v['taxaCentavos']),
    comissaoCentavos: n(v['comissaoCentavos']),
    itensQtd: n(v['itensQtd']),
  };
}

/** O resumo vazio de um dia (`resumoDoDia` do módulo relatorios). */
export const resumoVazio = (): Documento => resumoVazioDoDominio() as unknown as Documento;

const MAPAS_DO_RESUMO = ['porOrigem', 'porEdicao', 'porPagamento', 'porCategoria', 'porColecao', 'porVendedor'];
const fatiaZerada = (f: unknown): boolean =>
  Boolean(f) && typeof f === 'object' && Object.values(f as Documento).every((x) => x === 0);

/**
 * O resumo na forma de comparar (F6-T10.b): mapa `por*` ausente vale vazio, e a fatia toda zerada vale ausente. O
 * contribuidor do lote só incrementa as chaves que mudam, nunca envia mapa vazio, e uma venda tirada do resumo
 * (cancelamento, edição) deixa a chave dela com zeros: nada disso é diferença da soma das vendas.
 */
export function resumoComparavel(d: Documento): Documento {
  const r: Documento = { ...d };
  for (const m of MAPAS_DO_RESUMO)
    r[m] = Object.fromEntries(Object.entries((d[m] as Documento | undefined) ?? {}).filter(([, f]) => !fatiaZerada(f)));
  return r;
}

/** `Resumos/{AAAA-MM-DD}` de uma loja: as vendas de cada dia, no fuso da loja (D-68). */
export function calcularResumos(
  instantaneo: Instantaneo,
  empresaId: string,
  loja: LojaDaEmpresa,
): Map<string, Documento> {
  const { v2 } = caminhosDaEmpresa(empresaId, loja.id);
  const dias = new Map<string, ResumoDoDia>();
  for (const v of filhos(instantaneo, v2.colecao('loja/Vendas'))) {
    const em = instanteDe(v.dados['registradaEm']);
    if (!ativo(v.dados) || !em) continue;
    const venda = vendaParaResumo(v.dados, em);
    const dia = diaDoResumo(venda, loja.fusoHorario);
    dias.set(dia, somarVendaNoResumo(dias.get(dia) ?? resumoVazioDoDominio(), venda));
  }
  return new Map([...dias].map(([dia, r]) => [dia, r as unknown as Documento]));
}

/**
 * `Estoques/{depositoId}` (invariante 2): para cada depósito, a soma dos `delta` dos movimentos (o inventário da M008
 * incluído) e dos `estoqueDelta` das auditorias de venda. As vendas migradas não têm `estoqueDelta`: o efeito delas já
 * está no inventário.
 */
export function calcularEstoques(instantaneo: Instantaneo, empresaId: string): Map<string, Documento> {
  const { v2 } = caminhosDaEmpresa(empresaId, 'x');
  const saldos = new Map<
    string,
    { porVariante: Record<string, number>; porLote: Record<string, Record<string, number>>; lojaIds: unknown }
  >();
  for (const d of filhos(instantaneo, v2.colecao('empresa/Depositos')))
    saldos.set(d.id, { porVariante: {}, porLote: {}, lojaIds: d.dados['lojaIds'] ?? [] });
  const somar = (depositoId: unknown, varianteId: unknown, loteId: unknown, delta: unknown) => {
    const s = saldos.get(String(depositoId));
    if (!s || typeof varianteId !== 'string') return;
    s.porVariante[varianteId] = (s.porVariante[varianteId] ?? 0) + n(delta);
    if (typeof loteId === 'string') {
      const lotes = (s.porLote[varianteId] ??= {});
      lotes[loteId] = (lotes[loteId] ?? 0) + n(delta);
    }
  };
  for (const m of filhos(instantaneo, v2.colecao('empresa/MovimentosEstoque')))
    somar(m.dados['depositoId'], m.dados['varianteId'], m.dados['loteId'], m.dados['delta']);
  for (const a of filhos(instantaneo, v2.colecao('empresa/Auditoria'))) {
    if (a.dados['entidade'] !== 'Venda') continue;
    for (const e of (a.dados['estoqueDelta'] as Documento[] | null | undefined) ?? [])
      somar(e['depositoId'], e['varianteId'], e['loteId'], e['delta']);
  }
  const semZeros = (o: Record<string, number>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== 0));
  return new Map(
    [...saldos].map(([id, s]) => [
      id,
      {
        porVariante: semZeros(s.porVariante),
        porLote: Object.fromEntries(
          Object.entries(s.porLote)
            .map(([k, v]) => [k, semZeros(v)])
            .filter(([, v]) => Object.keys(v as object).length),
        ),
        lojaIds: s.lojaIds as Documento[keyof Documento],
      },
    ]),
  );
}
