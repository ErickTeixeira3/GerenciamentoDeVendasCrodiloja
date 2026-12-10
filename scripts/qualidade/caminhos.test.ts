// Regras do check:caminhos (F3-T08). O script lê os nomes das declarações por regex; aqui se confere que a leitura
// bate com o registro de verdade (`app/modulos.ts`).
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COLECOES_DECLARADAS, MODULOS_DE_DADOS } from '../../src/app/modulos';
import {
  chamadasDoSdk,
  ehCamadaDeDados,
  gruposForaDeMembros,
  NOMES_DE_ESTRUTURA,
  nomesDeclarados,
  nomesDeColecao,
  podeCitarColecoes,
  semComentarios,
} from './caminhosRegras.mjs';

describe('nomesDeclarados', () => {
  it('lê das declarações dos módulos (modulo.dados.ts e colecoes.ts) e da plataforma os mesmos nomes do registro (nome e nomeNaRaiz), mais Empresas e Lojas', () => {
    const textos = MODULOS_DE_DADOS.flatMap((m) =>
      ['modulo.dados.ts', 'colecoes.ts'].map((arquivo) => {
        const caminho = `src/modulos/${m.id}/${arquivo}`;
        return existsSync(caminho) ? readFileSync(caminho, 'utf8') : '';
      }),
    ).concat(readFileSync('src/plataforma/modulo.dados.ts', 'utf8')); // F4-T03.d: as da plataforma
    const esperado = new Set([
      ...NOMES_DE_ESTRUTURA,
      ...COLECOES_DECLARADAS.flatMap((c) => (c.nomeNaRaiz ? [c.nome, c.nomeNaRaiz] : [c.nome])),
    ]);
    expect(nomesDeclarados(textos)).toEqual(esperado);
  });
});

describe('regras', () => {
  const nomes = new Set(['Vendas', 'Eventos', 'Empresas', 'Lojas']);

  it('chamadas do SDK, fora de comentários', () => {
    const texto =
      "const r = doc(db, x);\n// collection(db)\n/* collectionGroup(db,\n 'a') */\nquery(collection(db, y));";
    expect(chamadasDoSdk(texto)).toEqual([
      { linha: 1, trecho: 'doc(' },
      { linha: 5, trecho: 'collection(' },
    ]);
  });

  it('collectionGroup só com grupoDeColecoes na mesma linha', () => {
    expect(gruposForaDeMembros("collectionGroup(db, caminhos.grupoDeColecoes('empresa/Membros'))")).toEqual([]);
    expect(gruposForaDeMembros("collectionGroup(db, 'Vendas')")).toHaveLength(1);
  });

  it('nome sozinho só conta na camada de dados; caminho conta em qualquer lugar', () => {
    const texto = "a('Vendas'); b(\"Eventos/x\"); c(`Empresas/${e}/Lojas/${l}`); d('Vendas de hoje');";
    expect(nomesDeColecao(texto, nomes, true).map((a) => a.trecho)).toEqual([
      "'Vendas'",
      '"Eventos/x"',
      '`Empresas/${e}/Lojas/${l}`',
    ]);
    expect(nomesDeColecao(texto, nomes, false).map((a) => a.trecho)).toEqual([
      '"Eventos/x"',
      '`Empresas/${e}/Lojas/${l}`',
    ]);
  });

  it('ignora especificadores de módulo e comentários', () => {
    const texto = "import V from './components/Vendas/VendasList';\n// 'Vendas/x'\nimport '@modulos/Vendas/y';";
    expect(nomesDeColecao(texto, nomes, true)).toEqual([]);
  });

  it('camada de dados e arquivos que podem citar coleções', () => {
    expect(ehCamadaDeDados('src/modulos/vendas/infra/repo.ts', '')).toBe(true);
    expect(ehCamadaDeDados('src/services/x.js', '')).toBe(true);
    expect(ehCamadaDeDados('src/App.jsx', "import { a } from 'firebase/firestore';")).toBe(true);
    expect(ehCamadaDeDados('src/App.jsx', "import { a } from 'firebase/auth';")).toBe(false);
    expect(podeCitarColecoes('src/plataforma/tenancy/caminhos.ts')).toBe(true);
    expect(podeCitarColecoes('src/modulos/vendas/modulo.dados.ts')).toBe(true);
    expect(podeCitarColecoes('src/modulos/vendas/colecoes.ts')).toBe(true);
    expect(podeCitarColecoes('src/modulos/vendas/infra/colecoes.ts')).toBe(false);
    expect(podeCitarColecoes('src/modulos/vendas/infra/x.test.ts')).toBe(true);
    expect(podeCitarColecoes('src/modulos/vendas/infra/x.ts')).toBe(false);
  });

  it('semComentarios mantém a contagem de linhas e textos com // dentro', () => {
    const texto = "a; // x\n/* b\nc */ d\nconst u = 'http://x';";
    expect(semComentarios(texto).split('\n')).toHaveLength(4);
    expect(semComentarios(texto)).toContain("'http://x'");
  });
});
