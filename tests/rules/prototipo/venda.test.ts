// Protótipo do RSK-15 (F6-T06.a): o lote da venda v2 passa nas regras de protótipo (`venda.rules`) e os negativos
// mínimos do plano §5.5 são negados. Roda no emulador, com `npm run test:rules`. As medições ficam em acessos.test.ts.
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, type Firestore, increment, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { configuracaoDoEmulador } from '../../../scripts/emu/portas.mjs';
import {
  carrinhoSintetico,
  DEPOSITO,
  DEPOSITO_DA_OUTRA_LOJA,
  diaDaLoja,
  EMPRESA,
  gravarLoteDaVenda,
  ITENS_DA_MAIOR_VENDA,
  LOJA,
  mesDaLoja,
  type OpcoesDoLote,
  OUTRA_LOJA,
  prepararDados,
  REGRAS_DO_PROTOTIPO,
  VENDEDOR,
  VENDEDOR_DA_OUTRA_EMPRESA,
  VENDEDOR_DA_OUTRA_LOJA,
} from './loteDaVenda';

let ambiente: RulesTestEnvironment;
const maiorVenda = carrinhoSintetico(ITENS_DA_MAIOR_VENDA);

const bancoDe = (uid: string) => ambiente.authenticatedContext(uid).firestore() as unknown as Firestore;
/** Grava o lote logado com a conta `uid`, que também vai em `vendedorUid` e na auditoria. */
const vender = (uid: string, opcoes: Omit<OpcoesDoLote, 'uid'>) => gravarLoteDaVenda(bancoDe(uid), { uid, ...opcoes });

async function lerSemRegras(caminho: string): Promise<Record<string, unknown> | undefined> {
  let dados: Record<string, unknown> | undefined;
  await ambiente.withSecurityRulesDisabled(async (contexto) => {
    dados = (await contexto.firestore().doc(caminho).get()).data();
  });
  return dados;
}

beforeAll(async () => {
  const { projeto, emuladores } = configuracaoDoEmulador(process.env);
  ambiente = await initializeTestEnvironment({
    projectId: projeto,
    firestore: { rules: REGRAS_DO_PROTOTIPO, host: emuladores.firestore.host, port: emuladores.firestore.port },
  });
});

afterAll(() => ambiente.cleanup());

beforeEach(() => prepararDados(ambiente));

describe('protótipo do lote da venda (RSK-15): aceitos', () => {
  it('a maior venda real (7 itens, 1 depósito) cria os contadores e, na venda seguinte, os incrementa', async () => {
    await assertSucceeds(vender(VENDEDOR, { vendaId: 'venda-1', itens: maiorVenda }));
    await assertSucceeds(vender(VENDEDOR, { vendaId: 'venda-2', itens: maiorVenda }));
    expect(await lerSemRegras(`Empresas/${EMPRESA}/Uso/${mesDaLoja(new Date())}`)).toMatchObject({ vendas: 2 });
    const estoque = await lerSemRegras(`Empresas/${EMPRESA}/Estoques/${DEPOSITO}`);
    expect(estoque).toMatchObject({ porVariante: { 'variante-1': 998, 'variante-7': 998, 'variante-8': 1000 } });
  });

  it('com 2 contribuidores futuros no mesmo lote', async () => {
    await assertSucceeds(vender(VENDEDOR, { vendaId: 'venda-1', itens: maiorVenda, contribuidores: 2 }));
  });

  it('o vendedor da outra loja vende na própria loja, com o depósito dela', async () => {
    const naLoja2 = { lojaId: OUTRA_LOJA, depositoId: DEPOSITO_DA_OUTRA_LOJA };
    await assertSucceeds(vender(VENDEDOR_DA_OUTRA_LOJA, { vendaId: 'venda-1', itens: maiorVenda, ...naLoja2 }));
  });
});

describe('protótipo do lote da venda (RSK-15): negados', () => {
  it('membro de outra empresa (com o mesmo id de loja)', async () => {
    await assertFails(vender(VENDEDOR_DA_OUTRA_EMPRESA, { vendaId: 'venda-1', itens: maiorVenda }));
  });

  it('membro de outra loja da mesma empresa', async () => {
    await assertFails(vender(VENDEDOR_DA_OUTRA_LOJA, { vendaId: 'venda-1', itens: maiorVenda }));
  });

  it('vendedor na própria loja baixando o depósito de outra loja', async () => {
    await assertFails(
      vender(VENDEDOR_DA_OUTRA_LOJA, {
        vendaId: 'venda-1',
        itens: maiorVenda,
        lojaId: OUTRA_LOJA,
        depositoId: DEPOSITO,
      }),
    );
  });

  it('contador sem a auditoria do lote', async () => {
    const db = bancoDe(VENDEDOR);
    const uso = doc(db, `Empresas/${EMPRESA}/Uso/${mesDaLoja(new Date())}`);
    const porOperacao = (ultimaOperacao: string) =>
      setDoc(uso, { vendas: increment(1), ultimaOperacao, atualizadoEm: serverTimestamp() }, { merge: true });
    await assertFails(porOperacao('Venda-inexistente-1'));
    // Uma auditoria que já existia antes do lote também não serve (`!exists`).
    await assertSucceeds(vender(VENDEDOR, { vendaId: 'venda-1', itens: maiorVenda }));
    await assertFails(porOperacao('Venda-venda-1-1'));
    // O lote sem a auditoria cai inteiro.
    await assertFails(vender(VENDEDOR, { vendaId: 'venda-2', itens: maiorVenda, sem: ['auditoria'] }));
    // O estoque também: baixa avulsa, citando a venda já gravada.
    await assertFails(
      updateDoc(doc(db, `Empresas/${EMPRESA}/Estoques/${DEPOSITO}`), {
        'porVariante.variante-1': increment(-1),
        ultimaOperacao: 'Venda-venda-1-1',
        atualizadoEm: serverTimestamp(),
      }),
    );
  });

  it('venda sem o incremento do uso do mês', async () => {
    await assertFails(vender(VENDEDOR, { vendaId: 'venda-1', itens: maiorVenda, sem: ['uso'] }));
  });

  it('incremento negativo ou arbitrário nos contadores', async () => {
    await assertSucceeds(vender(VENDEDOR, { vendaId: 'venda-1', itens: maiorVenda }));
    await assertFails(vender(VENDEDOR, { vendaId: 'venda-2', itens: maiorVenda, incrementoDoUso: -1 }));
    await assertFails(vender(VENDEDOR, { vendaId: 'venda-3', itens: maiorVenda, incrementoDoUso: 5 }));
    // Estoque diferente do `estoqueDelta` da auditoria (mais baixa, ou alta no lugar de baixa).
    await assertFails(vender(VENDEDOR, { vendaId: 'venda-4', itens: maiorVenda, deltaNoEstoque: () => -2 }));
    await assertFails(vender(VENDEDOR, { vendaId: 'venda-5', itens: maiorVenda, deltaNoEstoque: () => 1 }));
    // Edição direta do contador, sem operação.
    const uso = doc(bancoDe(VENDEDOR), `Empresas/${EMPRESA}/Uso/${mesDaLoja(new Date())}`);
    await assertFails(setDoc(uso, { vendas: 0 }, { merge: true }));
    expect(await lerSemRegras(`Empresas/${EMPRESA}/Uso/${mesDaLoja(new Date())}`)).toMatchObject({ vendas: 1 });
  });

  it('reenvio da mesma venda: o lote inteiro cai, com os incrementos', async () => {
    await assertSucceeds(vender(VENDEDOR, { vendaId: 'venda-1', itens: maiorVenda }));
    await assertFails(vender(VENDEDOR, { vendaId: 'venda-1', itens: maiorVenda }));
    expect(await lerSemRegras(`Empresas/${EMPRESA}/Uso/${mesDaLoja(new Date())}`)).toMatchObject({ vendas: 1 });
    const resumo = await lerSemRegras(`Empresas/${EMPRESA}/Lojas/${LOJA}/Resumos/${diaDaLoja(new Date())}`);
    expect(resumo).toMatchObject({ vendas: 1, itensQtd: ITENS_DA_MAIOR_VENDA });
    const estoque = await lerSemRegras(`Empresas/${EMPRESA}/Estoques/${DEPOSITO}`);
    expect(estoque).toMatchObject({ porVariante: { 'variante-1': 999 } });
  });
});
