// Os módulos de dados declarados batem com o grafo do plano §4.3 (o mesmo do dependency-cruiser) e com as regras
// das coleções (F3-T08).
import { describe, expect, it } from 'vitest';
import { conferirColecoes } from '@plataforma/registros/colecoes';
import { conferirModulos } from '@plataforma/registros/modulo';
import { criarRegistroDeColecoes } from '@plataforma/registros/colecoes';
import { criarCaminhos } from '@plataforma/tenancy/caminhos';
import { COLECOES_DECLARADAS, MODULOS_DE_DADOS } from '@app/modulos';
import grafo from '../../scripts/qualidade/grafo.cjs';

const GRAFO: Record<string, string[]> = grafo.GRAFO;

describe('módulos de dados (app/modulos.ts)', () => {
  it('lista sem problemas: ids únicos, dependências existentes, sem ciclo', () => {
    expect(conferirModulos(MODULOS_DE_DADOS)).toEqual([]);
  });

  it('cada módulo depende exatamente do que o grafo do plano permite', () => {
    const declarado = Object.fromEntries(MODULOS_DE_DADOS.map((m) => [m.id, [...m.dependeDe].sort()]));
    const doGrafo = Object.fromEntries(MODULOS_DE_DADOS.map((m) => [m.id, [...(GRAFO[m.id] ?? [])].sort()]));
    expect(declarado).toEqual(doGrafo);
  });

  it('cada coleção é do módulo que a declara, e as declarações não têm problema', () => {
    for (const m of MODULOS_DE_DADOS) for (const c of m.colecoes) expect(c.dono).toBe(m.id);
    expect(conferirColecoes(COLECOES_DECLARADAS)).toEqual([]);
  });

  it('no layout raiz, as coleções declaradas dão os nomes que o app grava hoje (v1)', () => {
    const raiz = { empresaId: 'crodiloja', lojaId: 'principal' };
    const caminhos = criarCaminhos(
      { tipo: 'raiz', contextoDaRaiz: raiz },
      raiz,
      criarRegistroDeColecoes(COLECOES_DECLARADAS),
    );
    const porChave = Object.fromEntries(
      COLECOES_DECLARADAS.map((c) => [
        c.documento ? `${c.escopo}/${c.nome}/${c.documento}` : `${c.escopo}/${c.nome}`,
        c.documento
          ? caminhos.documento(`${c.escopo}/${c.nome}/${c.documento}`)
          : caminhos.colecao(`${c.escopo}/${c.nome}`),
      ]),
    );
    expect(porChave).toEqual({
      'global/Sistema': 'Sistema',
      'empresa/Categorias': 'Categorias',
      'empresa/Colecoes': 'Colecoes',
      'empresa/Produtos': 'Produtos',
      'empresa/Depositos': 'Depositos',
      'empresa/Promocoes': 'Promocoes',
      'loja/Origens': 'Eventos',
      'loja/RegrasPreco': 'RegrasPreco',
      'loja/Vendas': 'Vendas',
      'loja/Configuracoes/formasPagamento': 'Configuracoes/formasPagamento',
    });
  });
});

describe('partes de interface dos módulos (app/modulos.ui.ts, F4-T08.b)', () => {
  it('cada uma tem a parte de dados do mesmo módulo; as seções de hoje, na ordem do menu de antes', async () => {
    const { MODULOS_DE_UI, SECOES_DECLARADAS } = await import('@app/modulos.ui');
    const dados = new Set(MODULOS_DE_DADOS.map((m) => m.id));
    for (const m of MODULOS_DE_UI) expect(dados.has(m.id)).toBe(true);
    expect(SECOES_DECLARADAS.map((s) => [s.id, s.aba, s.rotulo])).toEqual([
      ['pdv', 'pdv', 'shell.aba.pdv'],
      ['vendas', 'vendas', 'shell.aba.vendas'],
      ['produtos', 'produtos', 'shell.aba.produtos'],
      ['precos', 'regras', 'shell.aba.regras'],
    ]);
  });
});
