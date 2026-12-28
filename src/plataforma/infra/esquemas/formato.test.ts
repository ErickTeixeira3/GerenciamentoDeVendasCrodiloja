// Formato de leitura (F14-T01; AF-26, D-64, D-100): conversão das versões antigas, validação e carimbo pendente.
import { describe, expect, it } from 'vitest';
import * as z from 'zod/mini';

import { entidadeEditavel, INSTANTE, NOME } from './base';
import { formatoDeLeitura, lerNoFormato, type FormatoDeLeitura } from './formato';

const INSTANTE_GRAVADO = { seconds: 1_765_000_000, nanoseconds: 0 };
const METADADOS = {
  criadoEm: INSTANTE_GRAVADO,
  criadoPorUid: 'uid-1',
  atualizadoEm: INSTANTE_GRAVADO,
  atualizadoPorUid: 'uid-1',
  versao: 1,
  excluido: false,
  excluidoEm: null,
  excluidoPorUid: null,
};

const CAMPOS = {
  nome: NOME,
  apelido: z.optional(z.string()),
  cancelamento: z.nullable(z.strictObject({ em: INSTANTE, motivo: z.string() })),
};
const ESQUEMA_V2 = entidadeEditavel(CAMPOS);
const ESQUEMA_V3 = entidadeEditavel(CAMPOS, { versoes: [3] });
const DA_VERSAO = entidadeEditavel({ ...CAMPOS, vigenteDesde: INSTANTE }, { versoes: [3] });

const v2 = { ...METADADOS, schemaVersao: 2, nome: 'Caneca', cancelamento: null };
const v3 = { ...v2, schemaVersao: 3, apelido: 'Caneca' };

/** A versão 3 traz `apelido`, que na 2 é o próprio nome. */
const FORMATO: FormatoDeLeitura = formatoDeLeitura('loja/Coisas', {
  esquema: ESQUEMA_V3,
  esquemaDaVersao: DA_VERSAO,
  versaoAtual: 3,
  conversoes: { 2: (d) => ({ ...d, schemaVersao: 3, apelido: d['nome'] }) },
});

describe('formato de leitura', () => {
  it('a versão atual válida passa sem cópia', () => {
    const lido = lerNoFormato(FORMATO, v3);
    expect(lido).toEqual({ ok: true, dados: v3 });
    expect(lido.dados).toBe(v3);
  });

  it('a versão antiga é convertida até a atual e validada pelo esquema atual (D-64)', () => {
    expect(lerNoFormato(FORMATO, v2)).toEqual({ ok: true, dados: v3 });
  });

  it('sem a conversão de uma versão antiga, o documento segue como está, com o problema', () => {
    const v1 = { ...v2, schemaVersao: 1 };
    expect(lerNoFormato(FORMATO, v1)).toEqual({ ok: false, dados: v1, problema: 'sem conversão da schemaVersao 1' });
  });

  it('versão mais nova que a do app e versão ausente são problemas, sem conversão', () => {
    const v4 = { ...v3, schemaVersao: 4 };
    expect(lerNoFormato(FORMATO, v4)).toEqual({
      ok: false,
      dados: v4,
      problema: 'schemaVersao 4 desconhecida (o app conhece até a 3)',
    });
    const { schemaVersao: _sem, ...semVersao } = v3;
    expect(lerNoFormato(FORMATO, semVersao)).toMatchObject({
      ok: false,
      problema: 'schemaVersao ausente ou inválida',
    });
    expect(lerNoFormato(FORMATO, { ...v3, schemaVersao: 2.5 })).toMatchObject({ ok: false });
  });

  it('fora do esquema: diz o caminho e o motivo (até 3), e os dados seguem para o mapper tolerante', () => {
    const errado = { ...v3, nome: '' };
    const lido = lerNoFormato(FORMATO, errado);
    expect(lido.ok).toBe(false);
    expect(lido.dados).toBe(errado);
    expect(!lido.ok && lido.problema).toMatch(/^nome: /);
    const muitos = lerNoFormato(FORMATO, { ...v3, nome: 1, apelido: 2, versao: 'x', excluido: 'y' });
    expect(!muitos.ok && muitos.problema.split('; ')).toHaveLength(4);
    expect(!muitos.ok && muitos.problema.endsWith('; …')).toBe(true);
    expect(lerNoFormato(FORMATO, { ...v3, campoQueNaoExiste: 1 })).toMatchObject({ ok: false });
  });

  it('a hora do servidor ainda pendente (null no aparelho) não é problema, também num campo aninhado', () => {
    expect(lerNoFormato(FORMATO, { ...v3, atualizadoEm: null }).ok).toBe(true);
    expect(lerNoFormato(FORMATO, { ...v3, cancelamento: { em: null, motivo: 'x' } }).ok).toBe(true);
    // Um instante de outro tipo continua problema, e o null pendente não esconde outro problema.
    expect(lerNoFormato(FORMATO, { ...v3, atualizadoEm: 'ontem' })).toMatchObject({ ok: false });
    expect(lerNoFormato(FORMATO, { ...v3, atualizadoEm: null, nome: '' })).toMatchObject({ ok: false });
  });

  it('o documento de Versoes/{n} usa o esquema da versão (D-75)', () => {
    const daVersao = { ...v3, vigenteDesde: INSTANTE_GRAVADO };
    expect(lerNoFormato(FORMATO, daVersao, { daVersao: true }).ok).toBe(true);
    expect(lerNoFormato(FORMATO, daVersao).ok).toBe(false);
    // Sem esquema da versão, vale o da coleção.
    const semEsquemaDaVersao = formatoDeLeitura('loja/Coisas', { esquema: ESQUEMA_V2 });
    expect(lerNoFormato(semEsquemaDaVersao, v2, { daVersao: true }).ok).toBe(true);
  });

  it('sem validar, só converte (o mesmo documento já foi conferido)', () => {
    expect(lerNoFormato(FORMATO, { ...v2, nome: '' }, { validar: false })).toEqual({
      ok: true,
      dados: { ...v3, nome: '', apelido: '' },
    });
  });

  it('o formato padrão de uma coleção: schemaVersao 2, sem conversões', () => {
    const formato = formatoDeLeitura('loja/Coisas', { esquema: ESQUEMA_V2 });
    expect(formato).toEqual({ colecao: 'loja/Coisas', esquema: ESQUEMA_V2, versaoAtual: 2, conversoes: {} });
    expect(lerNoFormato(formato, v2)).toEqual({ ok: true, dados: v2 });
    expect(lerNoFormato(formato, v3).ok).toBe(false);
  });

  it('um esquema que recusa sem dizer o motivo ainda dá problema', () => {
    const mudo = formatoDeLeitura('loja/Coisas', { esquema: { safeParse: () => ({ success: false }) } });
    expect(lerNoFormato(mudo, v2)).toEqual({ ok: false, dados: v2, problema: 'fora do esquema' });
  });
});
