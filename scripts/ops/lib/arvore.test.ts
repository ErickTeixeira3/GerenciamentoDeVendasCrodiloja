// A árvore do backup (F15-T02; D-78): o incremental tem de dar exatamente o que o completo daria, lendo menos. O
// Firestore é simulado em memória (`tests/suporte/firestoreRest.ts`): sem rede e sem dado real (R-0017).
import { beforeEach, describe, expect, it } from 'vitest';
import { carimbo, criarFirestoreRest, docRest, RAIZ_REST, type DocRest } from '../../../tests/suporte/firestoreRest';
import { carimboDaColecao, criarLeituraDaArvore, lerArvoreDoBackup } from './arvore.mjs';
import { exigirOperacaoDeLeitura } from './leitura.mjs';

const ANTES = '2026-12-01T12:00:00Z';
const BASE = '2026-12-10T12:00:00Z';
const DEPOIS = '2026-12-11T12:00:00Z';
const E = 'Empresas/e1';
const L = `${E}/Lojas/l1`;
const texto = (stringValue: string) => ({ stringValue });

/** Uma empresa com loja, membros, vendas, uma entidade versionada e auditoria; outra empresa; e a raiz v1. */
function banco() {
  const plano = { assinatura: { mapValue: { fields: { planoId: texto('interno') } } } };
  return criarFirestoreRest([
    docRest(E, ANTES, plano),
    docRest(`${E}/Membros/u1`, ANTES),
    docRest(`${E}/Produtos/p1`, ANTES, { nome: texto('Botton') }),
    docRest(`${E}/Produtos/p1/Versoes/1`, ANTES),
    docRest(`${E}/Produtos/p2`, ANTES),
    docRest(`${E}/Produtos/p2/Versoes/1`, ANTES),
    docRest(`${E}/Auditoria/a1`, ANTES, {}, 'em'),
    docRest(L, ANTES),
    ...Array.from({ length: 650 }, (_, i) => docRest(`${L}/Vendas/v${i}`, ANTES)),
    docRest('Empresas/e2', ANTES, plano),
    docRest('Empresas/e2/Membros/u2', ANTES),
    docRest('Empresas/e2/Produtos/x', ANTES),
    docRest('Usuarios/u1', ANTES),
    docRest('Usuarios/u2', ANTES),
    docRest('Planos/interno', ANTES),
    docRest('Planos/interno/Versoes/1', ANTES),
    docRest('Migracoes/M001', ANTES),
    docRest('Categorias/antiga', ANTES, {}, null),
    docRest('Categorias/nova', ANTES),
  ]);
}

let servidor: ReturnType<typeof banco>;
let falhas: string[];
beforeEach(() => {
  servidor = banco();
  falhas = [];
});

/** Lê a árvore, conferindo que toda operação está na lista fechada de leitura. */
async function lerArvore(p: Parameters<typeof lerArvoreDoBackup>[1] = {}) {
  const leitura = criarLeituraDaArvore({
    raiz: RAIZ_REST,
    falhas,
    ler: async (metodo: string, url: string, corpo?: unknown) => {
      exigirOperacaoDeLeitura(metodo, url);
      return servidor.ler(metodo, url, corpo);
    },
  });
  servidor.chamadas.length = 0;
  const r = await lerArvoreDoBackup(leitura, p);
  return { ...r, leituras: leitura.leituras() };
}
type Arvore = Awaited<ReturnType<typeof lerArvore>>;
const comoAnterior = ({ colecoes }: Arvore) => ({
  inicio: BASE,
  arvore: { colecoes: [...colecoes.keys()], documentos: (c: string) => colecoes.get(c) as DocRest[] },
});
const conteudo = ({ colecoes }: Arvore) => Object.fromEntries([...colecoes].sort(([a], [b]) => (a < b ? -1 : 1)));

describe('backup completo', () => {
  it('lê a raiz, as subcoleções em qualquer nível, as páginas seguintes e o documento ausente com subcoleções', async () => {
    servidor.gravar(docRest(`${E}/Fantasma/f/Itens/i1`, ANTES));
    const r = await lerArvore();
    expect(r.colecoes.get(`${L}/Vendas`)).toHaveLength(650);
    expect(r.colecoes.get(`${E}/Produtos/p1/Versoes`)).toHaveLength(1);
    expect(r.colecoes.get(`${E}/Fantasma`)).toEqual([]);
    expect(r.colecoes.get(`${E}/Fantasma/f/Itens`)).toHaveLength(1);
    expect(r).toMatchObject({ ausentes: 1, relidas: [] });
    expect(falhas).toEqual([]);
  });

  it('a leitura que falha entra em falhas', async () => {
    servidor.falharEm(`${E}/Produtos`);
    await lerArvore();
    expect(falhas).toEqual([`coleção ${E}/Produtos: HTTP 503 fora do ar`]);
  });
});

describe('backup incremental', () => {
  it('sem mudança nenhuma, dá o mesmo que o completo e não relê o que já tem', async () => {
    const completo = await lerArvore();
    const r = await lerArvore({ anterior: comoAnterior(completo) });
    expect(conteudo(r)).toEqual(conteudo(completo));
    expect(r.relidas).toEqual(['Categorias']);
    expect(servidor.chamadas).not.toContain(`GET ${L}/Vendas`);
    expect(r.leituras).toBeLessThan(50);
    expect(completo.leituras).toBeGreaterThan(1300);
  });

  it('com documentos novos, editados e uma loja nova, dá o mesmo que um completo de agora', async () => {
    const anterior = comoAnterior(await lerArvore());
    servidor.gravar(
      docRest(`${E}/Produtos/p1`, DEPOIS, { nome: texto('Botton novo') }),
      docRest(`${E}/Produtos/p1/Versoes/2`, DEPOIS),
      docRest(`${E}/Produtos/p3`, DEPOIS),
      docRest(`${E}/Produtos/p3/Versoes/1`, DEPOIS),
      docRest(`${E}/Auditoria/a2`, DEPOIS, {}, 'em'),
      docRest(`${E}/Lojas/l2`, DEPOIS),
      docRest(`${E}/Lojas/l2/Vendas/v1`, DEPOIS),
      docRest(`${L}/Resumos/2026-12-11`, DEPOIS),
      // Mais de uma página de mudanças com o mesmo carimbo: o cursor desempata pelo nome.
      ...Array.from({ length: 610 }, (_, i) => docRest(`${L}/Vendas/n${i}`, DEPOIS)),
      docRest('Categorias/antiga', DEPOIS, { nome: texto('mudou') }, null),
    );
    const r = await lerArvore({ anterior });
    expect(conteudo(r)).toEqual(conteudo(await lerArvore()));
    expect(r.relidas).toEqual(['Categorias']);
    expect(falhas).toEqual([]);
  });

  it('relê a coleção quando a contagem não bate: um documento apagado ou gravado sem carimbo', async () => {
    const anterior = comoAnterior(await lerArvore());
    servidor.apagar(`${E}/Produtos/p2`);
    servidor.apagar(`${E}/Produtos/p2/Versoes/1`);
    servidor.gravar(docRest(`${L}/Vendas/sem-carimbo`, DEPOIS, {}, null));
    const r = await lerArvore({ anterior });
    expect(r.relidas).toEqual(['Categorias', `${L}/Vendas`, `${E}/Produtos`]);
    expect(conteudo(r)).toEqual(conteudo(await lerArvore()));
  });

  it('mantém as subcoleções de um documento apagado, que só aparece como ausente', async () => {
    const anterior = comoAnterior(await lerArvore());
    servidor.apagar(`${E}/Produtos/p2`);
    const primeiro = await lerArvore({ anterior });
    expect(primeiro.colecoes.get(`${E}/Produtos/p2/Versoes`)).toHaveLength(1);
    const segundo = await lerArvore({ anterior: comoAnterior(primeiro) });
    expect(conteudo(segundo)).toEqual(conteudo(await lerArvore()));
    expect(segundo).toMatchObject({ ausentes: 1, relidas: ['Categorias'] });
  });

  it('o corte tem margem: vê o que o servidor carimbou pouco antes do início do backup anterior', async () => {
    const anterior = comoAnterior(await lerArvore());
    servidor.gravar(docRest(`${E}/Produtos/p1`, '2026-12-10T11:55:00Z', { nome: texto('no limite') }));
    const r = await lerArvore({ anterior });
    expect(r.colecoes.get(`${E}/Produtos`)?.[0]?.fields).toMatchObject({ nome: texto('no limite') });
  });

  it('recusa depois de uma migração nova, que pode regravar com o carimbo antigo', async () => {
    const anterior = comoAnterior(await lerArvore());
    servidor.gravar(docRest('Migracoes/M099', DEPOIS));
    await expect(lerArvore({ anterior })).rejects.toThrow('Uma migração rodou depois do backup anterior (M099).');
  });

  it('a consulta que falha entra em falhas', async () => {
    const anterior = comoAnterior(await lerArvore());
    servidor.falharEm(L);
    await lerArvore({ anterior });
    expect(falhas.length).toBeGreaterThan(0);
  });
});

describe('backup de uma empresa só', () => {
  it('traz a empresa inteira, as contas dos membros e o plano, e nada de outra empresa nem da raiz v1', async () => {
    const { colecoes } = await lerArvore({ empresa: 'e1' });
    expect([...colecoes.keys()].filter((c) => !c.startsWith(`${E}/`)).sort()).toEqual([
      'Empresas',
      'Planos',
      'Planos/interno/Versoes',
      'Usuarios',
    ]);
    const nomes = [...colecoes.values()].flat().map((d) => d.name);
    expect(nomes.filter((n) => /e2|u2|Migracoes|Categorias/.test(n))).toEqual([]);
    expect(colecoes.get(`${L}/Vendas`)).toHaveLength(650);
  });

  it('incremental: parte de um completo e dá o mesmo que a empresa lida inteira', async () => {
    const anterior = comoAnterior(await lerArvore());
    servidor.gravar(docRest(`${L}/Vendas/nova`, DEPOIS));
    const r = await lerArvore({ anterior, empresa: 'e1' });
    const inteira = await lerArvore({ empresa: 'e1' });
    expect(conteudo(r)).toEqual(conteudo(inteira));
    expect(r.leituras).toBeLessThan(40);
  });

  it('recusa uma empresa que não existe', async () => {
    await expect(lerArvore({ empresa: 'nenhuma' })).rejects.toThrow('A empresa nenhuma não existe');
  });
});

describe('carimboDaColecao', () => {
  it('escolhe o campo que todos têm; sem ele, a coleção é relida inteira', () => {
    const doc = (fields: Record<string, unknown>) => ({ name: 'x', fields });
    expect(carimboDaColecao([doc({ atualizadoEm: carimbo(ANTES) })])).toBe('atualizadoEm');
    expect(carimboDaColecao([doc({ em: carimbo(ANTES) }), doc({ em: carimbo(BASE) })])).toBe('em');
    expect(carimboDaColecao([doc({ atualizadoEm: carimbo(ANTES) }), doc({})])).toBeNull();
    expect(carimboDaColecao([])).toBeNull();
  });
});
