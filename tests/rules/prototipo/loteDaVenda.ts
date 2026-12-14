// Protótipo do RSK-15 (F6-T06.a): dados sintéticos e o lote da venda v2 como o app vai gravar (plano §4.6): um único
// `writeBatch`, sem nenhuma leitura, com a venda, o estoque do depósito, o resumo do dia, o uso do mês e a auditoria.
// Nada aqui vem dos dados reais: só o tamanho da maior venda (7 itens, 1 depósito) foi medido na semente.
import { readFileSync } from 'node:fs';
import type { RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, type Firestore, increment, serverTimestamp, Timestamp, writeBatch } from 'firebase/firestore';
import { configuracaoDoEmulador } from '../../../scripts/emu/portas.mjs';

export const REGRAS_DO_PROTOTIPO = readFileSync('tests/rules/prototipo/venda.rules', 'utf8');

export const EMPRESA = 'empresa-a';
export const OUTRA_EMPRESA = 'empresa-b';
export const LOJA = 'loja-1';
export const OUTRA_LOJA = 'loja-2';
export const DEPOSITO = 'deposito-1';
export const DEPOSITO_DA_OUTRA_LOJA = 'deposito-2';
export const VENDEDOR = 'vendedor-loja-1';
export const VENDEDOR_DA_OUTRA_LOJA = 'vendedor-loja-2';
/** Vendedor da `loja-1` de outra empresa: mesmo id de loja, empresa diferente. */
export const VENDEDOR_DA_OUTRA_EMPRESA = 'vendedor-empresa-b';

/** Grupos do papel vendedor (plano §5.5; `PAPEIS_DA_LOJA.vendedor` em `plataforma/acesso`). */
const GRUPOS_DO_VENDEDOR = ['pdv.vender', 'desconto.manual', 'vendas.ver', 'vendas.alterar', 'estoque.movimentar'];

/** A maior venda real da semente `r4-20261214`: 7 linhas, 7 produtos, 7 unidades, 1 depósito. */
export const ITENS_DA_MAIOR_VENDA = 7;

export interface ItemSintetico {
  readonly varianteId: string;
  readonly quantidade: number;
  readonly precoCentavos: number;
}

export function carrinhoSintetico(linhas: number): ItemSintetico[] {
  return Array.from({ length: linhas }, (_, i) => ({
    varianteId: `variante-${i + 1}`,
    quantidade: 1,
    precoCentavos: 1000 + i * 100,
  }));
}

export async function prepararDados(ambiente: RulesTestEnvironment): Promise<void> {
  await ambiente.clearFirestore();
  await ambiente.withSecurityRulesDisabled(async (contexto) => {
    const db = contexto.firestore();
    const saldoInicial = Object.fromEntries(carrinhoSintetico(10).map((item) => [item.varianteId, 1000]));
    await db.doc(`Empresas/${EMPRESA}`).set({
      nome: 'Empresa A',
      situacao: 'ativa',
      situacaoLojas: { [LOJA]: 'ativa', [OUTRA_LOJA]: 'ativa' },
    });
    await db.doc(`Empresas/${OUTRA_EMPRESA}`).set({
      nome: 'Empresa B',
      situacao: 'ativa',
      situacaoLojas: { [LOJA]: 'ativa' },
    });
    const membro = (uid: string, lojaId: string) => ({
      uid,
      nome: uid,
      papelEmpresa: null,
      lojas: { [lojaId]: 'vendedor' },
      permissoes: { empresa: [], lojas: { [lojaId]: GRUPOS_DO_VENDEDOR } },
      ativo: true,
    });
    await db.doc(`Empresas/${EMPRESA}/Membros/${VENDEDOR}`).set(membro(VENDEDOR, LOJA));
    await db
      .doc(`Empresas/${EMPRESA}/Membros/${VENDEDOR_DA_OUTRA_LOJA}`)
      .set(membro(VENDEDOR_DA_OUTRA_LOJA, OUTRA_LOJA));
    await db
      .doc(`Empresas/${OUTRA_EMPRESA}/Membros/${VENDEDOR_DA_OUTRA_EMPRESA}`)
      .set(membro(VENDEDOR_DA_OUTRA_EMPRESA, LOJA));
    await db.doc(`Empresas/${EMPRESA}/Depositos/${DEPOSITO}`).set({ nome: 'Depósito 1', lojaIds: [LOJA] });
    await db.doc(`Empresas/${EMPRESA}/Estoques/${DEPOSITO}`).set({ porVariante: saldoInicial, lojaIds: [LOJA] });
    await db
      .doc(`Empresas/${EMPRESA}/Depositos/${DEPOSITO_DA_OUTRA_LOJA}`)
      .set({ nome: 'Depósito 2', lojaIds: [OUTRA_LOJA] });
    await db
      .doc(`Empresas/${EMPRESA}/Estoques/${DEPOSITO_DA_OUTRA_LOJA}`)
      .set({ porVariante: saldoInicial, lojaIds: [OUTRA_LOJA] });
  });
}

/** Troca as regras do emulador (o mesmo PUT do `initializeTestEnvironment`). */
export async function carregarRegras(regras: string): Promise<void> {
  const { projeto, emuladores } = configuracaoDoEmulador(process.env);
  const { host, port } = emuladores.firestore;
  const resposta = await fetch(`http://${host}:${port}/emulator/v1/projects/${projeto}:securityRules`, {
    method: 'PUT',
    body: JSON.stringify({ rules: { files: [{ content: regras }] } }),
  });
  if (!resposta.ok) throw new Error(await resposta.text());
}

const doisDigitos = (n: number) => String(n).padStart(2, '0');
/** Data no fuso da loja (America/Sao_Paulo, UTC-3), como as regras do protótipo calculam. */
function local(data: Date): Date {
  return new Date(data.getTime() - 3 * 3600 * 1000);
}
export const mesDaLoja = (data: Date) => {
  const d = local(data);
  return `${d.getUTCFullYear()}-${doisDigitos(d.getUTCMonth() + 1)}`;
};
export const diaDaLoja = (data: Date) => `${mesDaLoja(data)}-${doisDigitos(local(data).getUTCDate())}`;

export type DocumentoDoLote = 'venda' | 'estoque' | 'resumo' | 'uso' | 'auditoria';

export interface OpcoesDoLote {
  /** A conta logada que grava o lote (vai em `vendedorUid` e na auditoria). */
  readonly uid: string;
  readonly empresaId?: string;
  readonly lojaId?: string;
  readonly depositoId?: string;
  readonly vendaId: string;
  readonly itens: readonly ItemSintetico[];
  readonly registradaEm?: Date;
  /** Documentos a mais, de contribuidores futuros (plano §4.8), cada um com incremento amarrado à auditoria. */
  readonly contribuidores?: number;
  /** Para os negativos: o incremento do uso do mês (padrão 1) e o delta gravado no estoque (padrão −quantidade). */
  readonly incrementoDoUso?: number;
  readonly deltaNoEstoque?: (item: ItemSintetico) => number;
  /** Para os negativos: documentos que ficam fora do lote. */
  readonly sem?: readonly DocumentoDoLote[];
}

export function gravarLoteDaVenda(db: Firestore, o: OpcoesDoLote): Promise<void> {
  const { uid } = o;
  const empresaId = o.empresaId ?? EMPRESA;
  const lojaId = o.lojaId ?? LOJA;
  const depositoId = o.depositoId ?? DEPOSITO;
  const registradaEm = o.registradaEm ?? new Date();
  const fora = new Set(o.sem ?? []);
  const operacao = `Venda-${o.vendaId}-1`;
  const empresa = `Empresas/${empresaId}`;
  const loja = `${empresa}/Lojas/${lojaId}`;
  const totalCentavos = o.itens.reduce((soma, item) => soma + item.quantidade * item.precoCentavos, 0);
  const itensQtd = o.itens.reduce((soma, item) => soma + item.quantidade, 0);
  const estoqueDelta = Object.fromEntries(o.itens.map((item) => [item.varianteId, -item.quantidade]));
  const contador = { ultimaOperacao: operacao, atualizadoEm: serverTimestamp() };

  const lote = writeBatch(db);
  if (!fora.has('venda')) {
    lote.set(doc(db, `${loja}/Vendas/${o.vendaId}`), {
      codigo: o.vendaId.slice(0, 6).toUpperCase(),
      status: 'ativa',
      versao: 1,
      schemaVersao: 2,
      registradaEm: Timestamp.fromDate(registradaEm),
      criadoEm: serverTimestamp(),
      vendedorUid: uid,
      vendedorNome: uid,
      appVersao: '0.0.0+prototipo',
      versaoMotor: 'checkout@1',
      canal: 'pdv',
      origemId: 'origem-1',
      origemNome: 'Origem 1',
      edicaoId: null,
      depositoId,
      depositoNome: 'Depósito',
      caixaId: null,
      pagamentos: [{ forma: 'pix', valorCentavos: totalCentavos, parcelas: 1, transacao: null }],
      contextoPreco: { regra: null, promocoes: [], pagamentos: { versao: 1 } },
      descontosDesligados: [],
      clienteId: null,
      documentoFiscal: null,
      itens: o.itens.map((item) => ({
        produtoId: item.varianteId,
        varianteId: item.varianteId,
        produtoVersao: 1,
        tipoProduto: 'simples',
        nome: `Produto ${item.varianteId}`,
        quantidade: item.quantidade,
        precoTabelaCentavos: item.precoCentavos,
        precoUnitarioCentavos: item.precoCentavos,
        origemPreco: 'TABELA',
        subtotalCentavos: item.quantidade * item.precoCentavos,
        descontoAlocadoCentavos: 0,
        totalCentavos: item.quantidade * item.precoCentavos,
      })),
      ajustes: [],
      comissoes: [],
      subtotalCentavos: totalCentavos,
      descontoCentavos: 0,
      totalCentavos,
      taxaCentavos: 0,
      comissaoCentavos: 0,
      liquidoCentavos: totalCentavos,
      itensQtd,
      estoqueAplicado: o.itens.map((item) => ({
        varianteId: item.varianteId,
        depositoId,
        loteId: null,
        quantidade: item.quantidade,
      })),
      categoriaIds: [],
      colecaoIds: [],
      semCategoria: true,
      semColecao: true,
      observacoes: '',
      cancelamento: null,
    });
  }
  if (!fora.has('estoque')) {
    const porVariante = Object.fromEntries(
      o.itens.map((item) => [
        `porVariante.${item.varianteId}`,
        increment(o.deltaNoEstoque?.(item) ?? -item.quantidade),
      ]),
    );
    lote.update(doc(db, `${empresa}/Estoques/${depositoId}`), { ...porVariante, ...contador });
  }
  if (!fora.has('resumo')) {
    const porEntrada = { vendas: increment(1), itensQtd: increment(itensQtd), totalCentavos: increment(totalCentavos) };
    lote.set(
      doc(db, `${loja}/Resumos/${diaDaLoja(registradaEm)}`),
      {
        vendas: increment(1),
        itensQtd: increment(itensQtd),
        subtotalCentavos: increment(totalCentavos),
        descontoCentavos: increment(0),
        totalCentavos: increment(totalCentavos),
        porOrigem: { 'origem-1': porEntrada },
        porPagamento: { pix: porEntrada },
        ...contador,
      },
      { merge: true },
    );
  }
  if (!fora.has('uso')) {
    lote.set(
      doc(db, `${empresa}/Uso/${mesDaLoja(registradaEm)}`),
      { vendas: increment(o.incrementoDoUso ?? 1), ...contador },
      { merge: true },
    );
  }
  for (let i = 1; i <= (o.contribuidores ?? 0); i += 1) {
    lote.set(
      doc(db, `${loja}/ContribuidoresFuturos/contribuidor-${i}-${diaDaLoja(registradaEm)}`),
      { vendas: increment(1), ...contador },
      { merge: true },
    );
  }
  if (!fora.has('auditoria')) {
    lote.set(doc(db, `${empresa}/Auditoria/${operacao}`), {
      entidade: 'Venda',
      entidadeId: o.vendaId,
      lojaId,
      acao: 'criar',
      evento: 'VendaRegistrada',
      versao: 1,
      uid,
      em: serverTimestamp(),
      appVersao: '0.0.0+prototipo',
      origem: 'app',
      resumo: `Venda ${o.vendaId}`,
      alteracoes: null,
      estoqueDelta: { [depositoId]: estoqueDelta },
    });
  }
  return lote.commit();
}
