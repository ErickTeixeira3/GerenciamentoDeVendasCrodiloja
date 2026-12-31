// audit:schema, audit:invariantes e recálculo (F6-T04; plano §5.3) sobre o resultado das migrações na raiz sintética,
// com defeitos introduzidos de propósito: cada um tem de aparecer. Sem rede e sem dado real.
import { describe, expect, it } from 'vitest';
import { raizSintetica } from '../../../tests/suporte/raizSintetica';
import { criarContexto } from '../../migrations/lib/contexto';
import { configDaEmpresa } from '../../migrations/lib/empresas';
import { juntarGerados } from '../../migrations/lib/plano';
import type { Documento } from '../../migrations/lib/valores';
import { MIGRACOES } from '../../migrations/migracoes/index';
import { auditarEsquemas } from './esquemas';
import { auditarInvariantes } from './invariantes';
import { aplicarRecalculo, diferencasDoRecalculo } from './recalculo';
import { LIMITE_DO_DOCUMENTO, tamanhoNoFirestore } from './tamanho';

const E = 'Empresas/crodiloja';
const L = `${E}/Lojas/principal`;

function migrado(): Map<string, Documento> {
  const ctx = criarContexto(raizSintetica(), configDaEmpresa('crodiloja'));
  const gerados = juntarGerados(MIGRACOES.map((m) => ({ id: m.id, resultado: m.gerar(ctx) })));
  // Cópia rasa: os defeitos trocam campos inteiros, e os `Instante` continuam instâncias.
  return new Map([...gerados].map(([c, g]) => [c, { ...g.dados }]));
}
const mudar = (estado: Map<string, Documento>, caminho: string, campos: Documento) =>
  estado.set(caminho, { ...estado.get(caminho)!, ...campos });

describe('audit:schema', () => {
  it('aceita o resultado das migrações e conta a raiz v1 à parte', () => {
    const estado = migrado();
    estado.set('Produtos/p1', { nome: 'v1' });
    const r = auditarEsquemas(estado, 'crodiloja');
    expect(r.erros).toEqual([]);
    expect(r.conferidos).toBeGreaterThan(50);
    expect(r.foraDoModelo.get('Produtos')).toBe(1);
  });

  it('recusa campo a mais e tipo errado', () => {
    const estado = migrado();
    mudar(estado, `${E}/Produtos/p1`, { precoCentavos: 1.5 });
    mudar(estado, `${E}/Categorias/cat1`, { extra: true });
    const r = auditarEsquemas(estado, 'crodiloja');
    expect(r.erros.map((e) => e.split(':')[0])).toEqual([`${E}/Categorias/cat1`, `${E}/Produtos/p1`]);
  });

  it('recusa um valor que nenhum enum conhece, também dentro de lista e de mapa (F15-T05.e, AF-72)', () => {
    const estado = migrado();
    const venda = estado.get(`${L}/Vendas/v1`)!;
    const itens = venda['itens'] as Documento[];
    mudar(estado, `${L}/Vendas/v1`, { canal: 'marketplace', itens: [{ ...itens[0], origemPreco: 'PALPITE' }] });
    mudar(estado, E, { situacaoLojas: { principal: 'de férias' } });
    expect(auditarEsquemas(estado, 'crodiloja').erros).toEqual([
      `${E}: situacaoLojas.principal: valor fora dos conhecidos`,
      `${L}/Vendas/v1: canal: valor fora dos conhecidos`,
      `${L}/Vendas/v1: itens.0.origemPreco: valor fora dos conhecidos`,
    ]);
  });

  it('dentro da empresa, uma coleção que nenhum módulo declara é erro; a de outra empresa não conta (F15-T05.e)', () => {
    const estado = migrado();
    estado.set(`${E}/Rascunhos/r1`, {});
    estado.set(`${E}/Rascunhos/r2`, {});
    estado.set(`${L}/Vendas/v1/Anexos/a1`, {});
    estado.set('Empresas/outra/Rascunhos/r3', {});
    const r = auditarEsquemas(estado, 'crodiloja');
    expect(r.erros).toEqual([
      `${L}/Vendas/v1/Anexos: coleção que nenhum módulo declara (1 documento(s)).`,
      `${E}/Rascunhos: coleção que nenhum módulo declara (2 documento(s)).`,
    ]);
    expect(r.foraDoModelo.size).toBe(0);
  });
});

describe('audit:invariantes', () => {
  it('aponta cada defeito', () => {
    const estado = migrado();
    mudar(estado, `${L}/Vendas/v1`, { totalCentavos: 4999 });
    mudar(estado, `${E}/Estoques/dep1`, { porVariante: { p1: 1 } });
    mudar(estado, `${E}/Depositos/dep2`, { lojaIds: ['principal', 'outra'] });
    mudar(estado, `${L}/Configuracoes/estoque`, { depositoPadraoId: 'dep3' });
    mudar(estado, `${E}/Uso/atual`, { produtos: 99 });
    mudar(estado, E, { situacaoLojas: {} });
    estado.delete(`${E}/Produtos/p1/Versoes/1`);
    estado.delete(`Usuarios/${configDaEmpresa('crodiloja').gerentesUids[0]}`);
    mudar(estado, `${L}/Vendas/v2`, { origemId: 'sumiu' });
    const r = auditarInvariantes(estado, 'crodiloja');
    const texto = r.erros.join('\n');
    for (const trecho of [
      'v1: total 4999',
      'Σ pagamentos',
      'Estoques/dep1: porVariante',
      'Estoques/dep2: lojaIds',
      'cita loja(s) fora da empresa: outra',
      'depositoPadraoId',
      'Uso/atual',
      'situacaoLojas',
      'falta Versoes/1',
      'não tem conta',
    ])
      expect(texto).toContain(trecho);
    expect(r.avisos.join('\n')).toContain('origem sumiu órfã');
  });

  it('loja sem depósito: aviso enquanto nenhum a atende; erro quando há um e o padrão está vazio (F15-T02)', () => {
    const estado = migrado();
    const config = `${L}/Configuracoes/estoque`;
    mudar(estado, config, { depositoPadraoId: null });
    expect(auditarInvariantes(estado, 'crodiloja').erros).toEqual([expect.stringContaining('depositoPadraoId')]);
    for (const [caminho] of estado)
      if (caminho.startsWith(`${E}/Depositos/`) || caminho.startsWith(`${E}/Estoques/`))
        mudar(estado, caminho, { lojaIds: [] });
    const r = auditarInvariantes(estado, 'crodiloja');
    expect(r.erros.join('\n')).not.toContain('depositoPadraoId');
    expect(r.avisos).toContain(`${config}: a loja ainda não tem depósito.`);
    // Um id que não existe é erro mesmo sem nenhum depósito.
    mudar(estado, config, { depositoPadraoId: 'sumiu' });
    expect(auditarInvariantes(estado, 'crodiloja').erros.join('\n')).toContain('depositoPadraoId');
  });

  it('depósito excluído com saldo, na variante ou só no lote, é erro (F15-T02, AF-36)', () => {
    const estado = migrado();
    const excluido = [...estado].find(([c, d]) => c.startsWith(`${E}/Depositos/`) && d['excluido'] === true)?.[0];
    const caminho = excluido!.replace('/Depositos/', '/Estoques/');
    expect(auditarInvariantes(estado, 'crodiloja')).toMatchObject({
      erros: [],
      conferidos: { '2. depósitos excluídos': 1 },
    });
    mudar(estado, caminho, { porVariante: { p1: 0, p2: 3 }, porLote: { p2: { l1: 3, l2: 0 } } });
    expect(auditarInvariantes(estado, 'crodiloja').erros).toContain(
      `${caminho}: depósito excluído com 2 saldo(s) diferente(s) de zero.`,
    );
  });

  it('origem de outra loja é erro de isolamento', () => {
    const estado = migrado();
    const loja2 = `${E}/Lojas/segunda`;
    estado.set(loja2, { ...estado.get(`${E}/Lojas/principal`)! });
    estado.set(`${loja2}/Origens/evX`, { ...estado.get(`${L}/Origens/ev1`)! });
    mudar(estado, E, { situacaoLojas: { principal: 'ativa', segunda: 'ativa' } });
    mudar(estado, `${L}/Vendas/v1`, { origemId: 'evX' });
    expect(auditarInvariantes(estado, 'crodiloja').erros.join('\n')).toContain('é da loja segunda');
  });

  it('as referências fora das vendas: o movimento sem depósito ou de outra empresa é erro; o resto, aviso (F15-T05.e, AF-72)', () => {
    const limpo = migrado();
    const antes = auditarInvariantes(limpo, 'crodiloja');
    expect(antes.erros).toEqual([]);
    expect(antes.conferidos).toMatchObject({ '9. movimentos': expect.any(Number), '9. promoções': 1 });

    const estado = migrado();
    const movimentos = [...estado.keys()].filter((c) => c.startsWith(`${E}/MovimentosEstoque/`));
    mudar(estado, movimentos[0]!, { depositoId: 'sumiu' });
    mudar(estado, movimentos[1]!, { lojaId: 'vizinha' });
    mudar(estado, movimentos[2]!, { produtoId: 'p-sumiu' });
    mudar(estado, `${E}/Promocoes/pr1`, { alvoIds: ['cat-sumiu'], escopo: { lojaIds: null, origemIds: ['or-sumiu'] } });
    estado.set(`${E}/ProdutosCustos/custo-sumiu`, { porVariante: {} });
    mudar(estado, `${L}/RegrasPreco/ev2`, { precosPorProdutoCentavos: { 'regra-sumiu': 100 } });
    const r = auditarInvariantes(estado, 'crodiloja');
    expect(r.erros).toContain(`${movimentos[0]}: movimento no depósito sumiu, que não existe.`);
    expect(r.erros).toContain(`${movimentos[1]}: cita loja(s) fora da empresa: vizinha (isolamento).`);
    const avisos = r.avisos.filter((a) => a.includes('referência órfã'));
    for (const id of ['p-sumiu', 'cat-sumiu', 'or-sumiu', 'custo-sumiu', 'regra-sumiu'])
      expect(avisos.filter((a) => a.includes(id))).toHaveLength(1);
  });

  it('empresa ausente', () => {
    expect(auditarInvariantes(new Map(), 'crodiloja').erros).toEqual([`${E}: a empresa não existe.`]);
  });
});

describe('resumo gravado pelo contribuidor do lote (F6-T10.b)', () => {
  it('mapa ausente vale vazio e fatia zerada vale ausente; uma diferença de verdade continua erro', () => {
    const estado = migrado();
    const caminho = `${L}/Resumos/2026-11-05`;
    const { porEdicao: _e, porColecao: _c, ...semMapas } = estado.get(caminho)!;
    const porOrigem = {
      ...(semMapas['porOrigem'] as Documento),
      velha: { vendas: 0, itensQtd: 0, totalCentavos: 0, subtotalTabelaCentavos: 0 },
    };
    estado.set(caminho, { ...semMapas, porOrigem });
    expect(auditarInvariantes(estado, 'crodiloja').erros).toEqual([]);
    expect(diferencasDoRecalculo(estado, 'crodiloja').map((d) => d.caminho)).toEqual([]);
    mudar(estado, caminho, {
      porOrigem: { ...porOrigem, velha: { vendas: 1, itensQtd: 0, totalCentavos: 0, subtotalTabelaCentavos: 0 } },
    });
    expect(auditarInvariantes(estado, 'crodiloja').erros).toEqual([`${caminho}: ≠ soma das vendas do dia.`]);
  });
});

describe('recálculo', () => {
  it('sem diferença no resultado das migrações; com diferença, grava só o que mudou', async () => {
    const estado = migrado();
    expect(diferencasDoRecalculo(estado, 'crodiloja')).toEqual([]);
    mudar(estado, `${E}/Uso/2026-11`, { vendas: 7 });
    estado.set(`${L}/Resumos/2026-10-01`, { ...estado.get(`${L}/Resumos/2026-11-05`)! });
    const difs = diferencasDoRecalculo(estado, 'crodiloja');
    expect(difs.map((d) => d.caminho)).toEqual([`${L}/Resumos/2026-10-01`, `${E}/Uso/2026-11`]);
    const lotes: unknown[][] = [];
    const n = await aplicarRecalculo(
      { projeto: 'demo-x', gravar: async (w) => (lotes.push(w), { status: 200, json: {} }) },
      new Map([[`${E}/Uso/2026-11`, 't1']]),
      difs,
      new Date('2026-12-15T10:00:00Z'),
    );
    expect(n).toBe(2);
    expect(lotes[0]).toMatchObject([{ currentDocument: { exists: false } }, { currentDocument: { updateTime: 't1' } }]);
  });
});

describe('resumo de schemaVersao 2, sem o "sem regra" (F11-T06)', () => {
  it('é diferença da soma das vendas, e o recálculo grava o "sem regra" na schemaVersao 3', async () => {
    const estado = migrado();
    const caminho = `${L}/Resumos/2026-11-05`;
    const atual = estado.get(caminho)!;
    expect(atual['schemaVersao']).toBe(3);
    const semRegra = (f: unknown) => {
      const { semRegraCentavos: _s, ...resto } = f as Documento;
      return resto;
    };
    const { semRegraCentavos: _total, ...v2 } = atual;
    for (const m of ['porOrigem', 'porPagamento', 'porCategoria', 'porColecao', 'porVendedor', 'porEdicao'])
      if (v2[m]) v2[m] = Object.fromEntries(Object.entries(v2[m] as Documento).map(([k, f]) => [k, semRegra(f)]));
    estado.set(caminho, {
      ...v2,
      schemaVersao: 2,
      semCategoria: semRegra(v2['semCategoria']),
      semColecao: semRegra(v2['semColecao']),
    });
    expect(auditarEsquemas(estado, 'crodiloja').erros).toEqual([]);
    expect(auditarInvariantes(estado, 'crodiloja').erros).toEqual([`${caminho}: ≠ soma das vendas do dia.`]);
    const difs = diferencasDoRecalculo(estado, 'crodiloja');
    expect(difs.map((d) => [d.caminho, d.schemaVersao])).toEqual([[caminho, 3]]);
    const lotes: unknown[][] = [];
    await aplicarRecalculo(
      { projeto: 'demo-x', gravar: async (w) => (lotes.push(w), { status: 200, json: {} }) },
      new Map([[caminho, 't1']]),
      difs,
      new Date('2026-12-21T10:00:00Z'),
    );
    const [[escrita]] = lotes as [[{ update: { fields: Record<string, unknown> } }]];
    const campos = escrita.update.fields;
    expect(campos['schemaVersao']).toEqual({ integerValue: '3' });
    expect(campos).toHaveProperty('semRegraCentavos');
  });
});

describe('tamanho (invariante 10)', () => {
  it('conta texto, número, instante, lista, mapa e referência', () => {
    expect(tamanhoNoFirestore('A/b', { x: 'ab' })).toBe(20 + 5 + 32);
    const grande = { x: 'a'.repeat(LIMITE_DO_DOCUMENTO) };
    const estado = migrado();
    estado.set(`${E}/Categorias/grande`, { ...estado.get(`${E}/Categorias/cat1`)!, ...grande });
    expect(auditarInvariantes(estado, 'crodiloja').erros.join('\n')).toContain('acima de');
  });
});
