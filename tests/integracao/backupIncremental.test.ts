// O backup incremental no protocolo de verdade (F15-T02; D-78), contra o emulador: as gravações são as do app, com o
// carimbo que as regras exigem do servidor, e o resultado tem de ser igual ao de um backup completo de agora. Os casos
// um a um estão em `scripts/ops/lib/arvore.test.ts`, num Firestore simulado. Dados sintéticos.
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';

import { centavos } from '@plataforma/dominio/dinheiro';
import { emuladorDaInstancia } from '../../scripts/seed/lib/carga.mjs';
import { criarLeituraDaArvore, lerArvoreDoBackup } from '../../scripts/ops/lib/arvore.mjs';
import { campos } from '../e2e/suporte/dados';
import { EMPRESA, LOJA, criarAparelho, limparEmulador, metaV2, type Aparelho } from './suporte';

const emulador = emuladorDaInstancia(process.env);
const ANTIGO = new Date('2026-01-10T12:00:00Z');

let a: Aparelho;
beforeAll(() => {
  a = criarAparelho();
});
afterAll(() => a.encerrar());
beforeEach(() => limparEmulador());

async function lerArvore(p: Parameters<typeof lerArvoreDoBackup>[1] = {}) {
  const falhas: string[] = [];
  const leitura = criarLeituraDaArvore({
    raiz: emulador.documentos.replace(/\/documents$/, ''),
    falhas,
    ler: async (metodo: string, url: string, corpo?: unknown) => ({
      status: 200,
      json: await emulador.chamar(metodo, url, corpo),
    }),
  });
  const r = await lerArvoreDoBackup(leitura, p);
  expect(falhas).toEqual([]);
  return { ...r, leituras: leitura.leituras() };
}
const emOrdem = (colecoes: Map<string, unknown>) =>
  Object.fromEntries([...colecoes].sort(([x], [y]) => (x < y ? -1 : 1)));

/** `n` documentos numa coleção só de inclusão, todos com o mesmo carimbo. */
const movimentos = (prefixo: string, n: number, em: Date) =>
  emulador.gravar(
    Array.from({ length: n }, (_, i) => ({
      caminho: `${EMPRESA}/MovimentosEstoque/${prefixo}${i}`,
      fields: campos({ em, delta: 1 } as never),
    })),
  );

it(
  'depois de gravações do app e de um documento apagado, é igual a um backup completo e lê menos',
  { timeout: 60_000 },
  async () => {
    await movimentos('antigo', 100, ANTIGO);
    const produtos = a.sessao.repositorios.produtos;
    const criado = await produtos.criar({ nome: 'Botton', precoCentavos: centavos(500) });
    if (!criado.ok) throw new Error(criado.erro.codigo);
    const { id } = criado.valor;
    await a.semear(`${EMPRESA}/Categorias/c1`, { ...metaV2(), nome: 'Bottons', nomeBusca: 'bottons' });
    await a.semear(`${EMPRESA}/Categorias/c2`, { ...metaV2(), nome: 'Imãs', nomeBusca: 'imas' });
    const inicio = new Date().toISOString();
    const { colecoes } = await lerArvore();

    // Edita uma entidade versionada, cria outra e uma origem, grava mais de uma página de movimentos e apaga um documento.
    expect(await produtos.atualizar(id, { nome: 'Botton grande', precoCentavos: centavos(700) })).toMatchObject({
      ok: true,
    });
    expect(await produtos.criar({ nome: 'Chaveiro', precoCentavos: centavos(900) })).toMatchObject({ ok: true });
    expect(await a.sessao.repositorios.origens.criar('Feira', null)).toMatchObject({ ok: true });
    await movimentos('novo', 305, new Date());
    await emulador.chamar('DELETE', `${emulador.documentos}/${EMPRESA}/Categorias/c2`, undefined);

    const incremental = await lerArvore({
      anterior: {
        inicio,
        arvore: { colecoes: [...colecoes.keys()], documentos: (c: string) => colecoes.get(c) ?? [] },
      },
    });
    const completo = await lerArvore();
    expect(emOrdem(incremental.colecoes)).toEqual(emOrdem(completo.colecoes));
    expect(incremental.relidas).toEqual([`${EMPRESA}/Categorias`]);
    expect(completo.colecoes.get(`${EMPRESA}/MovimentosEstoque`)).toHaveLength(405);
    expect(completo.colecoes.get(`${EMPRESA}/Produtos/${id}/Versoes`)).toHaveLength(2);
    expect(completo.colecoes.get(`${LOJA}/Origens`)).toHaveLength(1);
    expect(incremental.leituras).toBeLessThan(completo.leituras - 150);
  },
);
