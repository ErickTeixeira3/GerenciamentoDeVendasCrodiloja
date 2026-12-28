import { describe, expect, it } from 'vitest';
import { avaliarAlertas, criarFontesDeAlerta, fontesLigadas } from '@plataforma/alertas/alertas';
import { criarInicializadores, documentosIniciais } from './inicializadores';
import { conferirModulos, ordenarModulos } from './modulo';
import { criarPontosDeSlot } from './slots';

describe('ModuloDef (D-72, D-73)', () => {
  const modulos = [
    { id: 'vendas', dependeDe: ['catalogo', 'estoque'] },
    { id: 'estoque', dependeDe: ['catalogo'] },
    { id: 'catalogo', dependeDe: [] },
  ];

  it('lista válida e ordem de montagem com as dependências antes', () => {
    expect(conferirModulos(modulos)).toEqual([]);
    expect(ordenarModulos(modulos).map((m) => m.id)).toEqual(['catalogo', 'estoque', 'vendas']);
    expect(ordenarModulos([{ id: 'a', dependeDe: ['fora'] }]).map((m) => m.id)).toEqual(['a']);
  });

  it('acusa id vazio ou repetido, dependência inexistente e ciclo', () => {
    expect(
      conferirModulos([
        { id: '', dependeDe: [] },
        { id: 'a', dependeDe: ['b'] },
        { id: 'a', dependeDe: [] },
        { id: 'b', dependeDe: ['c', 'x'] },
        { id: 'c', dependeDe: ['a'] },
      ]),
    ).toEqual(['módulo sem id', 'a: repetido', 'b: depende de x, que não existe', 'ciclo: a → b → c → a']);
  });
});

describe('slots de interface (D-73)', () => {
  it('o dono declara; quem está acima contribui, em ordem e conforme o recurso', () => {
    const slots = criarPontosDeSlot<string>('catalogo', ['catalogo.produto.card'])
      .contribuir('catalogo.produto.card', { id: 'estoque', ordem: 20, componente: 'Saldo' })
      .contribuir('catalogo.produto.card', { id: 'validade', ordem: 10, componente: 'Lote', requerRecurso: 'lotes' })
      .congelar();
    expect(slots.doSlot('catalogo.produto.card').map((c) => c.componente)).toEqual(['Lote', 'Saldo']);
    expect(slots.doSlot('catalogo.produto.card', () => false).map((c) => c.id)).toEqual(['estoque']);
    expect(slots.doSlot('nao.declarado')).toEqual([]);
    expect(() => slots.contribuir('catalogo.produto.card', { id: 'x', ordem: 0, componente: '' })).toThrow(
      /congelados/,
    );
  });

  it('slot não declarado e id repetido são erro', () => {
    const slots = criarPontosDeSlot<string>('vendas', ['vendas.historico.kpis']);
    expect(() => slots.contribuir('vendas.pdv.topo', { id: 'a', ordem: 0, componente: '' })).toThrow(/não declarado/);
    slots.contribuir('vendas.historico.kpis', { id: 'a', ordem: 0, componente: '' });
    expect(() => slots.contribuir('vendas.historico.kpis', { id: 'a', ordem: 1, componente: '' })).toThrow(/repetido/);
    expect(slots.slots).toEqual(['vendas.historico.kpis']);
  });
});

describe('inicializadores e alertas (D-73; E-13 e E-27 preparadas)', () => {
  it('junta o que cada módulo cria, por escopo e na ordem de registro', () => {
    const inicializadores = criarInicializadores()
      .registrar('estoque', {
        modulo: 'estoque',
        escopo: 'empresa',
        criar: ({ empresaId }) => [{ modulo: 'estoque', colecao: 'Depositos', id: 'principal', dados: { empresaId } }],
      })
      .registrar('pagamentos', {
        modulo: 'pagamentos',
        escopo: 'loja',
        criar: ({ lojaId }) => [{ modulo: 'pagamentos', colecao: 'Configuracoes', id: 'formas', dados: { lojaId } }],
      });
    expect(documentosIniciais(inicializadores, 'empresa', { empresaId: 'e1' })).toEqual([
      { modulo: 'estoque', colecao: 'Depositos', id: 'principal', dados: { empresaId: 'e1' } },
    ]);
    expect(documentosIniciais(inicializadores, 'loja', { empresaId: 'e1', lojaId: 'l1' })[0]?.dados).toEqual({
      lojaId: 'l1',
    });
  });

  it('nenhuma fonte de alerta hoje; uma fonte só roda ligada e com o recurso', () => {
    const vazias = criarFontesDeAlerta<{ hoje: string }>();
    expect(avaliarAlertas(vazias, { validade: true }, { hoje: '2026-12-09' })).toEqual([]);
    const fontes = criarFontesDeAlerta<{ hoje: string }>()
      .registrar('validade', {
        requerRecurso: 'lotes',
        avaliar: ({ hoje }) => [{ nivel: 'atencao', mensagem: `Lote L1 vence depois de ${hoje}`, entidadeId: 'L1' }],
      })
      .registrar('estoqueMinimo', { avaliar: () => [{ nivel: 'info', mensagem: 'Anel abaixo do mínimo' }] });
    expect(avaliarAlertas(fontes, { validade: true }, { hoje: '2026-12-09' })).toEqual([
      { fonte: 'validade', nivel: 'atencao', mensagem: 'Lote L1 vence depois de 2026-12-09', entidadeId: 'L1' },
    ]);
    expect(avaliarAlertas(fontes, { validade: true, estoqueMinimo: true }, { hoje: '' }, () => false)).toEqual([
      { fonte: 'estoqueMinimo', nivel: 'info', mensagem: 'Anel abaixo do mínimo' },
    ]);
    expect(avaliarAlertas(fontes, {}, { hoje: '' })).toEqual([]);
  });

  it('as fontes ligadas são as de `ativo: true` no documento da configuração (F14-T02.c)', () => {
    expect(
      fontesLigadas({
        validade: { ativo: true, diasAntecedencia: 30 },
        estoqueMinimo: { ativo: false },
        atualizadoEm: { segundos: 1 },
        schemaVersao: 1,
        nulo: null,
      }),
    ).toEqual({ validade: true });
    expect(fontesLigadas({})).toEqual({});
  });
});
