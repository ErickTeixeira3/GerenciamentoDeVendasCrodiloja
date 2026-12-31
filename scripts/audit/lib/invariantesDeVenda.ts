// Invariantes das vendas e do estoque (F6-T04; plano §5.3, itens 1 a 3 e 9). Funções puras sobre um instantâneo.
import type { Documento } from '../../migrations/lib/valores';
import { mesmoDocumento } from '../../migrations/lib/valores';
import { calcularEstoques } from './contadores';
import { filhos, type Instantaneo } from './instantaneo';

/** Erros (o que quebra uma invariante) e avisos (referências órfãs, item 9). */
export interface Achados {
  readonly erros: string[];
  readonly avisos: string[];
}

const n = (v: unknown): number => (typeof v === 'number' ? v : 0);
const lista = (v: unknown): Documento[] => (Array.isArray(v) ? (v as Documento[]) : []);
const soma = (itens: readonly Documento[], campo: string): number => itens.reduce((t, i) => t + n(i[campo]), 0);

/** Item 3: as contas de uma venda e o estoque aplicado. */
export function conferirVenda(caminho: string, v: Documento, a: Achados): void {
  const erro = (texto: string) => a.erros.push(`${caminho}: ${texto}`);
  const itens = lista(v['itens']);
  const subtotal = n(v['subtotalCentavos']);
  const desconto = n(v['descontoCentavos']);
  const total = n(v['totalCentavos']);
  if (subtotal !== soma(itens, 'subtotalCentavos'))
    erro(`subtotal ${subtotal} ≠ Σ itens ${soma(itens, 'subtotalCentavos')}.`);
  const ajustes = soma(lista(v['ajustes']), 'valorCentavos');
  const alocado = soma(itens, 'descontoAlocadoCentavos');
  if (desconto !== ajustes || desconto !== alocado)
    erro(`desconto ${desconto}, Σ ajustes ${ajustes} e Σ alocado ${alocado} diferem.`);
  if (total !== subtotal - desconto) erro(`total ${total} ≠ subtotal − desconto (${subtotal - desconto}).`);
  if (total < 0) erro(`total negativo (${total}).`);
  const liquido = n(v['totalCentavos']) - n(v['taxaCentavos']);
  if (n(v['liquidoCentavos']) !== liquido) erro(`líquido ${n(v['liquidoCentavos'])} ≠ total − taxa (${liquido}).`);
  const comissoes = soma(lista(v['comissoes']), 'valorCentavos');
  if (n(v['comissaoCentavos']) !== comissoes) erro(`comissão ${n(v['comissaoCentavos'])} ≠ Σ comissões ${comissoes}.`);
  const pagamentos = soma(lista(v['pagamentos']), 'valorCentavos');
  if (pagamentos !== total) erro(`Σ pagamentos ${pagamentos} ≠ total ${total}.`);

  const aplicado = new Map<string, number>();
  for (const e of lista(v['estoqueAplicado'])) {
    const k = `${String(e['varianteId'])}|${String(e['depositoId'])}|${String(e['loteId'] ?? '')}`;
    aplicado.set(k, (aplicado.get(k) ?? 0) + n(e['quantidade']));
  }
  const esperado = new Map<string, number>();
  if (v['status'] !== 'cancelada') {
    for (const i of itens) {
      const k = `${String(i['varianteId'])}|${String(v['depositoId'])}|`;
      esperado.set(k, (esperado.get(k) ?? 0) + n(i['quantidade']));
    }
  }
  const ordenar = (m: Map<string, number>) => [...m].filter(([, q]) => q !== 0).sort();
  if (!mesmoDocumento(ordenar(aplicado), ordenar(esperado)))
    erro(
      v['status'] === 'cancelada'
        ? 'venda cancelada com estoque aplicado.'
        : 'estoqueAplicado não corresponde aos itens no depósito da venda.',
    );
}

export interface ColecoesDaEmpresa {
  readonly lojas: ReadonlySet<string>;
  readonly depositos: ReadonlyMap<string, Documento>;
  readonly produtos: ReadonlyMap<string, Documento>;
  readonly categorias: ReadonlyMap<string, Documento>;
  readonly colecoes: ReadonlyMap<string, Documento>;
  /** Origens de cada loja. */
  readonly origensPorLoja: ReadonlyMap<string, ReadonlySet<string>>;
}

/** Item 1 e 9: uma referência de loja aponta para a mesma loja; a que não aponta para nada é órfã (aviso). */
export function conferirOrigemDaLoja(
  caminho: string,
  origemId: unknown,
  lojaId: string,
  c: ColecoesDaEmpresa,
  a: Achados,
): void {
  if (typeof origemId !== 'string') return;
  if (c.origensPorLoja.get(lojaId)?.has(origemId)) return;
  const outra = [...c.origensPorLoja].find(([, ids]) => ids.has(origemId))?.[0];
  if (outra) a.erros.push(`${caminho}: a origem ${origemId} é da loja ${outra}, não da ${lojaId} (isolamento).`);
  else a.avisos.push(`${caminho}: origem ${origemId} órfã.`);
}

/** Itens 1 e 9 nas vendas de uma loja: origem da mesma loja; depósito e produtos da empresa. */
export function conferirReferenciasDaVenda(
  caminho: string,
  v: Documento,
  lojaId: string,
  c: ColecoesDaEmpresa,
  a: Achados,
): void {
  conferirOrigemDaLoja(caminho, v['origemId'], lojaId, c, a);
  if (typeof v['depositoId'] === 'string' && !c.depositos.has(v['depositoId']))
    a.avisos.push(`${caminho}: depósito ${v['depositoId']} órfão.`);
  const orfaos = lista(v['itens']).filter((i) => !c.produtos.has(String(i['produtoId']))).length;
  if (orfaos) a.avisos.push(`${caminho}: ${orfaos} item(ns) com produto órfão.`);
}

/**
 * Item 2: um depósito excluído tem todos os saldos zerados (F15-T02, AF-36). O estoque que ficasse ali sumiria das telas
 * sem baixa: a exclusão zera ou transfere os saldos antes (D-95).
 */
export function conferirDepositoExcluido(instantaneo: Instantaneo, caminho: string, a: Achados): void {
  const estoque = instantaneo.get(caminho);
  const comSaldo = Object.values((estoque?.['porVariante'] as Record<string, unknown> | undefined) ?? {});
  const lotes = Object.values((estoque?.['porLote'] as Record<string, Documento> | undefined) ?? {});
  const restantes = [...comSaldo, ...lotes.flatMap((l) => Object.values(l))].filter((q) => n(q) !== 0).length;
  if (restantes) a.erros.push(`${caminho}: depósito excluído com ${restantes} saldo(s) diferente(s) de zero.`);
}

/** Item 2: o saldo gravado de cada depósito é a soma dos movimentos e das auditorias de venda. */
export function conferirEstoques(instantaneo: Instantaneo, empresaId: string, colecao: string, a: Achados): number {
  const calculados = calcularEstoques(instantaneo, empresaId);
  const gravados = new Map(filhos(instantaneo, colecao).map((d) => [d.id, d.dados]));
  for (const id of gravados.keys())
    if (!calculados.has(id)) a.erros.push(`${colecao}/${id}: saldo de um depósito que não existe.`);
  for (const [id, calc] of calculados) {
    const g = gravados.get(id);
    const caminho = `${colecao}/${id}`;
    const porVariante = (g?.['porVariante'] as Record<string, number> | undefined) ?? {};
    const semZeros = Object.fromEntries(Object.entries(porVariante).filter(([, q]) => q !== 0));
    if (!mesmoDocumento(semZeros, calc['porVariante']))
      a.erros.push(`${caminho}: porVariante ≠ Σ movimentos e vendas.`);
    const porLote = (g?.['porLote'] as Record<string, Record<string, number>> | undefined) ?? {};
    for (const [varianteId, lotes] of Object.entries(porLote)) {
      const totalDosLotes = Object.values(lotes).reduce((t, q) => t + q, 0);
      if (totalDosLotes !== (porVariante[varianteId] ?? 0))
        a.erros.push(`${caminho}: Σ porLote de ${varianteId} ≠ porVariante.`);
    }
    if (g && !mesmoDocumento([...lista(g['lojaIds'])].sort(), [...lista(calc['lojaIds'])].sort()))
      a.erros.push(`${caminho}: lojaIds ≠ Depositos.lojaIds.`);
  }
  return calculados.size;
}
