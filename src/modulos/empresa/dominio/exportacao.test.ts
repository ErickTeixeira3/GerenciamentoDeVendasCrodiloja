import { describe, expect, it } from 'vitest';

import { declararColecao } from '@plataforma/registros/colecoes';

import {
  chaveExportavel,
  colecoesParaExportar,
  escaparCelulaCsv,
  exportarParaJson,
  gerarCsv,
  gerarPlanilhasDoPacote,
  type PacoteDeExportacao,
} from './exportacao';

describe('empresa/dominio/exportacao (F8-T10, E-28)', () => {
  it('filtra coleções declaradas por escopo, ignorando globais e reservadas', () => {
    const declaracoes = [
      declararColecao('global', 'Sistema', { dono: 'plataforma' }),
      declararColecao('empresa', 'Produtos', { dono: 'catalogo' }),
      declararColecao('empresa', 'Clientes', { dono: 'plataforma', reservada: true }),
      declararColecao('loja', 'Vendas', { dono: 'vendas' }),
    ];
    expect(colecoesParaExportar(declaracoes, 'empresa').map(chaveExportavel)).toEqual([
      'empresa/Produtos',
      'loja/Vendas',
    ]);
    expect(colecoesParaExportar(declaracoes, 'loja').map(chaveExportavel)).toEqual(['loja/Vendas']);
  });

  it('escapa células CSV com proteção contra fórmulas e gera planilhas UTF-8 com BOM', () => {
    expect(escaparCelulaCsv(null)).toBe('');
    expect(escaparCelulaCsv(undefined)).toBe('');
    expect(escaparCelulaCsv(12)).toBe('12');
    expect(escaparCelulaCsv(true)).toBe('true');
    expect(escaparCelulaCsv('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(escaparCelulaCsv('a;b"c')).toBe('"a;b""c"');
    expect(escaparCelulaCsv({ a: 1 })).toBe('"{""a"":1}"');

    const csv = gerarCsv(['id', 'nome'], [{ id: '1', nome: 'Botton' }]);
    expect(csv).toBe('\uFEFFid;nome\r\n1;Botton');
  });

  it('[AF-74] número negativo sai como número, data sem aspas, e só o texto ganha a proteção contra fórmulas', () => {
    expect(escaparCelulaCsv(-150)).toBe('-150');
    expect(escaparCelulaCsv('-150')).toBe("'-150");
    const data = new Date('2026-12-31T12:00:00Z');
    expect(escaparCelulaCsv(data)).toBe('2026-12-31T12:00:00.000Z');
    expect(escaparCelulaCsv({ toDate: () => data })).toBe('2026-12-31T12:00:00.000Z');
  });

  it('serializa JSON com datas ISO e gera planilhas apenas para coleções com documentos', () => {
    const data = new Date('2026-12-17T12:00:00Z');
    const pacote: PacoteDeExportacao = {
      versao: 1,
      exportadoEm: data.toISOString(),
      escopo: 'empresa',
      empresaId: 'crodiloja',
      lojaId: null,
      colecoes: [
        { chave: 'empresa/Produtos', lojaId: null, documentos: [{ id: 'p1', dados: { nome: 'Botton', em: data } }] },
        {
          chave: 'loja/Vendas',
          lojaId: 'principal',
          documentos: [{ id: 'v1', dados: { total: 1000, ts: { toDate: () => data }, lista: [1] } }],
        },
        { chave: 'empresa/Categorias', lojaId: null, documentos: [] },
      ],
    };
    const json = exportarParaJson(pacote);
    expect(json).toContain('2026-12-17T12:00:00.000Z');

    const planilhas = gerarPlanilhasDoPacote(pacote);
    expect(planilhas).toHaveLength(2);
    expect(planilhas[0]?.nomeArquivo).toBe('crodiloja-empresa-produtos.csv');
    expect(planilhas[1]?.nomeArquivo).toBe('crodiloja-principal-loja-vendas.csv');
  });
});
