// Esquemas v2 de todas as coleções (F6-T01.b; D-72, D-79; plano §5.2 e §5.3): toda coleção declarada pelo app tem
// esquema no manifesto do dono (menos as reservadas), e os maiores documentos previstos cabem no limite (invariante 10).
import { describe, expect, it } from 'vitest';

import { COLECOES_DECLARADAS, MODULOS_DE_DADOS } from '@app/modulos';
import { ESQUEMA_DO_PRODUTO } from '@modulos/catalogo/infra/esquemas';
import { ESQUEMA_DO_ESTOQUE } from '@modulos/estoque/infra/esquemas';
import { ESQUEMA_DO_RESUMO } from '@modulos/relatorios/infra/esquemas';
import { ESQUEMA_DA_VENDA } from '@modulos/vendas/infra/esquemas';
import { FORMATOS_DAS_COLECOES } from '@app/formatosDasColecoes';
import { RESUMOS, SCHEMA_VERSAO_DO_RESUMO } from '@modulos/relatorios/colecoes';
import { DEPOSITOS, SCHEMA_VERSAO_DO_DEPOSITO } from '@modulos/estoque/colecoes';
import { SCHEMA_VERSAO_DOS_ALERTAS } from '@plataforma/modulo.dados';
import { SCHEMA_VERSAO_V2 } from '@plataforma/infra/esquemas/base';
import { lerNoFormato } from '@plataforma/infra/esquemas/formato';
import { conferirEsquemas } from '@plataforma/registros/colecoes';
import { MANIFESTOS_POR_DONO, TODOS_OS_ESQUEMAS } from '../../scripts/modelo/manifestos';
import { CONTADOR_NEUTRO, INSTANTE_NEUTRO, METADADOS_NEUTROS, tamanhoNoFirestore } from '../suporte/esquemas';

const MANIFESTOS = MANIFESTOS_POR_DONO;

const LIMITE = 900 * 1024;
const id = (prefixo: string, n: number) => `${prefixo}${String(n).padStart(19, '0')}`;
const porIds = <V>(prefixo: string, n: number, valor: V) =>
  Object.fromEntries(Array.from({ length: n }, (_, i) => [id(prefixo, i), valor]));

describe('manifestos de esquemas', () => {
  it('toda coleção declarada tem esquema no manifesto do dono, e só as reservadas não têm', () => {
    expect(Object.keys(MANIFESTOS).sort()).toEqual(['plataforma', ...MODULOS_DE_DADOS.map((m) => m.id)].sort());
    const todos = TODOS_OS_ESQUEMAS;
    const somaDasChaves = Object.values(MANIFESTOS).reduce((t, m) => t + Object.keys(m).length, 0);
    expect(Object.keys(todos)).toHaveLength(somaDasChaves);
    expect(conferirEsquemas(COLECOES_DECLARADAS, todos)).toEqual([]);
    for (const [dono, manifesto] of Object.entries(MANIFESTOS)) {
      const doDono = COLECOES_DECLARADAS.filter((d) => d.dono === dono);
      expect({ dono, problemas: conferirEsquemas(doDono, manifesto) }).toEqual({ dono, problemas: [] });
    }
  });
});

describe('formatos de leitura do app (F14-T01; AF-26, D-100)', () => {
  it('toda coleção com esquema tem formato, com a versão atual e a conversão de cada versão antiga', () => {
    expect(Object.keys(FORMATOS_DAS_COLECOES).sort()).toEqual(Object.keys(TODOS_OS_ESQUEMAS).sort());
    for (const [chave, formato] of Object.entries(FORMATOS_DAS_COLECOES)) {
      expect(formato.colecao).toBe(chave);
      expect(formato.esquema).toBe(TODOS_OS_ESQUEMAS[chave]?.esquema);
      const maisNova = lerNoFormato(formato, { schemaVersao: formato.versaoAtual + 1 });
      expect({ chave, ok: maisNova.ok }).toEqual({ chave, ok: false });
      // A versão 1 é o layout `raiz`, só arquivo (M015): nenhuma coleção v2 a converte.
      const v1 = lerNoFormato(formato, { schemaVersao: 1 });
      expect({ chave, v1 }).toEqual({
        chave,
        v1: { ok: false, dados: { schemaVersao: 1 }, problema: 'sem conversão da schemaVersao 1' },
      });
      for (let v = SCHEMA_VERSAO_V2; v < formato.versaoAtual; v += 1) {
        expect({ chave, v, conversao: typeof formato.conversoes[v] }).toEqual({ chave, v, conversao: 'function' });
      }
    }
    // Os resumos gravam a 3 (F11-T06). Os depósitos e os alertas leem a 3, com o estoque mínimo (F14-T06, E-27), e
    // gravam a 2 até ele ser construído; as outras coleções leem e gravam a 2 (`SCHEMA_VERSAO_GRAVADA`).
    const outras = Object.values(FORMATOS_DAS_COLECOES).filter((f) => f.versaoAtual !== SCHEMA_VERSAO_V2);
    expect(outras.map((f) => [f.colecao, f.versaoAtual]).sort()).toEqual(
      [
        [RESUMOS, SCHEMA_VERSAO_DO_RESUMO],
        [DEPOSITOS, SCHEMA_VERSAO_DO_DEPOSITO],
        ['empresa/Configuracoes/alertas', SCHEMA_VERSAO_DOS_ALERTAS],
      ].sort(),
    );
  });
});

describe('tamanho dos maiores documentos (invariante 10: até 900 KB)', () => {
  it('Estoques/{depositoId}: 20.000 variantes e 5.000 lotes', () => {
    const estoque = {
      ...CONTADOR_NEUTRO,
      porVariante: porIds('v', 20_000, -12_345),
      porLote: Object.fromEntries(Array.from({ length: 5_000 }, (_, i) => [id('v', i), { [id('l', i)]: 999 }])),
      lojaIds: ['principal'],
    };
    expect(ESQUEMA_DO_ESTOQUE.safeParse(estoque).success).toBe(true);
    expect(tamanhoNoFirestore('Empresas/crodiloja/Estoques/d1', estoque)).toBeLessThan(LIMITE);
  });

  it('Resumos/{dia}: 1.000 categorias, 1.000 coleções, 200 origens, 200 edições, 100 vendedores e 10 formas', () => {
    // A schemaVersao 3 (F11-T06), com o "sem regra" em cada fatia: o maior formato.
    const fatia = {
      vendas: 9_999,
      itensQtd: 99_999,
      totalCentavos: 999_999_999,
      subtotalTabelaCentavos: 999_999_999,
      semRegraCentavos: 999_999_999,
    };
    const resumo = {
      ...CONTADOR_NEUTRO,
      schemaVersao: 3,
      vendas: 9_999,
      canceladas: 99,
      itensQtd: 99_999,
      subtotalCentavos: 1,
      subtotalTabelaCentavos: 1,
      semRegraCentavos: 1,
      descontoCentavos: 1,
      totalCentavos: 1,
      taxaCentavos: 1,
      comissaoCentavos: 1,
      porOrigem: porIds('o', 200, fatia),
      porEdicao: porIds('e', 200, fatia),
      porPagamento: porIds('f', 10, fatia),
      porCategoria: porIds('c', 1_000, fatia),
      porColecao: porIds('k', 1_000, fatia),
      porVendedor: porIds('u', 100, fatia),
      semCategoria: fatia,
      semColecao: fatia,
    };
    expect(ESQUEMA_DO_RESUMO.safeParse(resumo).success).toBe(true);
    expect(tamanhoNoFirestore('Empresas/crodiloja/Lojas/principal/Resumos/2026-12-14', resumo)).toBeLessThan(LIMITE);
  });

  it('Vendas: 300 linhas, com nomes de 200 caracteres', () => {
    const nome = 'x'.repeat(200);
    const item = {
      produtoId: id('p', 1),
      varianteId: id('p', 1),
      produtoVersao: 99,
      tipoProduto: 'simples',
      nome,
      varianteDescricao: nome,
      categoriaId: id('c', 1),
      categoriaNome: nome,
      colecaoId: id('k', 1),
      colecaoNome: nome,
      unidade: 'un',
      quantidade: 1,
      precoTabelaCentavos: 1,
      precoUnitarioCentavos: 1,
      origemPreco: 'TABELA',
      subtotalCentavos: 1,
      descontoAlocadoCentavos: 0,
      totalCentavos: 1,
    };
    const venda = {
      ...METADADOS_NEUTROS,
      codigo: 'ABC123',
      status: 'ativa',
      registradaEm: INSTANTE_NEUTRO,
      vendedorUid: 'uid-1',
      vendedorNome: nome,
      appVersao: '0.0.0+abc1234',
      versaoMotor: 'checkout@2',
      canal: 'pdv',
      origemId: 'o1',
      origemNome: nome,
      edicaoId: null,
      depositoId: 'd1',
      depositoNome: nome,
      caixaId: null,
      pagamentos: [{ forma: 'pix', valorCentavos: 300, parcelas: 1, transacao: null }],
      contextoPreco: {
        regra: { id: 'o1', versao: 1 },
        promocoes: Array.from({ length: 50 }, (_, i) => ({ id: id('pr', i), versao: 1 })),
        pagamentos: { versao: 1 },
      },
      descontosDesligados: [],
      clienteId: null,
      documentoFiscal: null,
      itens: Array.from({ length: 300 }, () => item),
      ajustes: [],
      comissoes: [],
      subtotalCentavos: 300,
      descontoCentavos: 0,
      totalCentavos: 300,
      taxaCentavos: 0,
      comissaoCentavos: 0,
      liquidoCentavos: 300,
      itensQtd: 300,
      estoqueAplicado: Array.from({ length: 300 }, (_, i) => ({
        varianteId: id('p', i),
        depositoId: 'd1',
        loteId: null,
        quantidade: 1,
      })),
      categoriaIds: Array.from({ length: 300 }, (_, i) => id('c', i)),
      colecaoIds: Array.from({ length: 300 }, (_, i) => id('k', i)),
      semCategoria: false,
      semColecao: false,
      observacoes: 'x'.repeat(2000),
      cancelamento: null,
      legado: false,
    };
    expect(ESQUEMA_DA_VENDA.safeParse(venda).success).toBe(true);
    expect(tamanhoNoFirestore('Empresas/crodiloja/Lojas/principal/Vendas/v1', venda)).toBeLessThan(LIMITE);
  });

  it('Produtos: 500 variantes e a miniatura no limite', () => {
    const variante = (i: number) => ({
      id: id('v', i),
      atributos: { Tamanho: 'GG', Cor: 'Azul-marinho' },
      sku: 'x'.repeat(60),
      codigoBarras: '7891234567890',
      precoCentavos: null,
      unidade: 'un',
      casasDecimais: 0,
      controlaLote: false,
      ativo: true,
    });
    const produto = {
      ...METADADOS_NEUTROS,
      nome: 'x'.repeat(200),
      nomeBusca: 'x'.repeat(200),
      tipo: 'simples',
      controlaEstoque: true,
      precoCentavos: 1,
      categoriaId: null,
      colecaoId: null,
      disponivelEm: null,
      canais: ['pdv'],
      opcoes: [],
      variantes: Array.from({ length: 500 }, (_, i) => variante(i)),
      componentes: [],
      ativo: true,
      miniatura: 'x'.repeat(11_000),
      temFoto: true,
    };
    expect(ESQUEMA_DO_PRODUTO.safeParse(produto).success).toBe(true);
    expect(tamanhoNoFirestore('Empresas/crodiloja/Produtos/p1', produto)).toBeLessThan(LIMITE);
  });

  it('a conta do tamanho segue as regras do Firestore', () => {
    // nome: 16 + ('A' + 1) + ('b' + 1) = 20; campos: 'x' (2) + 'ab' (3), 't' (2) + 8, 'n' (2) + 1; + 32.
    expect(tamanhoNoFirestore('A/b', { x: 'ab', t: INSTANTE_NEUTRO, n: null })).toBe(20 + 5 + 10 + 3 + 32);
    expect(tamanhoNoFirestore('A/b', { l: [true, 1], m: { y: 'é' } })).toBe(20 + 2 + 9 + 2 + 2 + 3 + 32);
  });
});
