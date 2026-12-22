// Testes do gerador das regras v2 (F6-T06.b): a descrição dos esquemas, a estrutura, a conta de acessos, a montagem
// (com os problemas que ela acusa) e o `firestore.rules` em dia com as fontes.
import fs from 'node:fs';
import path from 'node:path';

import * as z from 'zod/mini';
import { describe, expect, it } from 'vitest';

import { COLECOES_DECLARADAS } from '@app/modulos';
import { DIA, ID, INSTANTE } from '@plataforma/infra/esquemas/base';
import { descreverEsquema } from '@plataforma/infra/esquemas/descrever';
import { chaveDaColecao, declararColecao } from '@plataforma/registros/colecoes';

import { TODOS_OS_ESQUEMAS } from '../modelo/manifestos';

import { acessosDaExpressao, acessosDaRegra, contarAcessos, funcoesDasRegras, type LoteDeReferencia } from './acessos';
import { funcoesDaAuditoria } from './auditoria';
import { condicao, funcaoDeEstrutura, nomeDaChave, regexDasRegras, semConferencia } from './estrutura';
import { chaveDoMatch, montarRegras, type EntradaDaMontagem } from './montar';
import { acoesVisiveisDe, ARQUIVO_DAS_REGRAS_V2, montarRegrasV2 } from './regrasV2';

describe('descreverEsquema', () => {
  it('descreve os blocos dos esquemas v2', () => {
    expect(descreverEsquema(ID)).toEqual({ tipo: 'texto', id: true, max: 1500 });
    expect(descreverEsquema(INSTANTE)).toEqual({ tipo: 'instante' });
    expect(descreverEsquema(DIA)).toMatchObject({ tipo: 'texto', regex: expect.any(String) });
    expect(descreverEsquema(z.string().check(z.minLength(1), z.maxLength(5)))).toEqual({
      tipo: 'texto',
      min: 1,
      max: 5,
    });
    expect(descreverEsquema(z.int().check(z.gte(0), z.lte(9)))).toEqual({ tipo: 'inteiro', min: 0, max: 9 });
    expect(descreverEsquema(z.int().check(z.refine((v) => v !== 0)))).toEqual({ tipo: 'inteiro', opaco: true });
    expect(descreverEsquema(z.number())).toEqual({ tipo: 'numero' });
    expect(descreverEsquema(z.boolean())).toEqual({ tipo: 'booleano' });
    expect(descreverEsquema(z.null())).toEqual({ tipo: 'nulo' });
    expect(descreverEsquema(z.unknown())).toEqual({ tipo: 'qualquer' });
    expect(descreverEsquema(z.literal(['a', 'b']))).toEqual({ tipo: 'literal', valores: ['a', 'b'] });
    expect(descreverEsquema(z.nullable(z.boolean()))).toEqual({ tipo: 'anulavel', de: { tipo: 'booleano' } });
    expect(descreverEsquema(z.optional(z.boolean()))).toEqual({ tipo: 'opcional', de: { tipo: 'booleano' } });
    expect(descreverEsquema(z.array(z.boolean()).check(z.maxLength(3)))).toEqual({
      tipo: 'lista',
      de: { tipo: 'booleano' },
      max: 3,
    });
    expect(descreverEsquema(z.record(z.string(), z.boolean()))).toMatchObject({ tipo: 'mapa' });
    expect(descreverEsquema(z.union([z.boolean(), z.null()]))).toMatchObject({ tipo: 'uniao' });
    expect(descreverEsquema(z.strictObject({ a: z.boolean() }))).toEqual({
      tipo: 'objeto',
      campos: { a: { tipo: 'booleano' } },
    });
  });

  it('recusa o que não sabe descrever', () => {
    expect(() => descreverEsquema({})).toThrow(/não é um esquema/);
    expect(() => descreverEsquema(z.object({ a: z.boolean() }))).toThrow(/não é estrito/);
    expect(() => descreverEsquema(z.date())).toThrow(/tipo sem descrição/);
    expect(() => descreverEsquema(z.string().check(z.length(3)))).toThrow(/verificação sem descrição/);
  });
});

describe('estrutura', () => {
  it('nomes, regex e condições', () => {
    expect(nomeDaChave('loja/Configuracoes/formasPagamento')).toBe('LojaConfiguracoesFormasPagamento');
    expect(regexDasRegras('^\\d{4}$')).toBe('^[0-9]{4}$');
    expect(condicao({ tipo: 'literal', valores: [2] }, 'v')).toBe('v == 2');
    expect(condicao({ tipo: 'literal', valores: ['a', null] }, 'v')).toBe("v in ['a', null]");
    expect(condicao({ tipo: 'texto', valores: ['x'] }, 'v')).toContain("v in ['x']");
    expect(condicao({ tipo: 'inteiro', min: 1, max: 2 }, 'v')).toBe('v is int && v >= 1 && v <= 2');
    expect(condicao({ tipo: 'numero' }, 'v')).toBe('v is number');
    expect(condicao({ tipo: 'booleano' }, 'v')).toBe('v is bool');
    expect(condicao({ tipo: 'nulo' }, 'v')).toBe('v == null');
    expect(condicao({ tipo: 'qualquer' }, 'v')).toBe('true');
    expect(condicao({ tipo: 'uniao', opcoes: [{ tipo: 'nulo' }, { tipo: 'booleano' }] }, 'v')).toBe(
      '((v == null) || (v is bool))',
    );
    expect(condicao({ tipo: 'lista', de: { tipo: 'nulo' }, min: 1, max: 2 }, 'v')).toBe(
      'v is list && v.size() >= 1 && v.size() <= 2',
    );
    expect(() => condicao({ tipo: 'opcional', de: { tipo: 'nulo' } }, 'v')).toThrow(/opcional fora/);
  });

  it('objeto: campos obrigatórios e opcionais, metadados só na lista', () => {
    const esquema = z.strictObject({ versao: z.int(), a: z.boolean(), b: z.optional(z.boolean()) });
    const funcao = funcaoDeEstrutura('empresa/Teste', esquema);
    expect(funcao).toContain('function esquemaEmpresaTeste(d)');
    expect(funcao).toContain("d.keys().hasOnly(['versao', 'a', 'b'])");
    expect(funcao).toContain("d.keys().hasAll(['versao', 'a'])");
    expect(funcao).toContain("(!('b' in d) || d.b is bool)");
    expect(funcao).not.toContain('d.versao is int');
    expect(funcaoDeEstrutura('empresa/Teste', z.strictObject({ a: z.boolean() }), true)).toContain(
      'esquemaVersaoEmpresaTeste',
    );
    expect(() => funcaoDeEstrutura('x', z.boolean())).toThrow(/precisa ser um objeto/);
  });

  it('relata o que a estrutura não confere', () => {
    const esquema = z.strictObject({
      l: z.array(z.boolean()),
      m: z.optional(z.record(z.string(), z.boolean())),
      i: z.int().check(z.refine((v) => v > 0)),
      u: z.union([z.nullable(z.array(z.boolean())), z.boolean()]),
      ok: z.boolean(),
    });
    expect(semConferencia(descreverEsquema(esquema))).toEqual(['l[]', 'm{}', 'i (refine)', 'u[]']);
  });
});

describe('acessos (conta estática)', () => {
  const regras = [
    'function a() { return get(/x) && b(); }',
    'function b() { return exists(/y) && a(); }',
    'match /C/{id} {',
    '  allow read: if a() || getAfter(/z) == null; // get(/comentario)',
    '  allow write: if true;',
    '}',
  ].join('\n');

  it('conta as chamadas alcançáveis, sem repetir função nem comentário', () => {
    expect(funcoesDasRegras(regras).size).toBe(2);
    expect(acessosDaExpressao('a()', funcoesDasRegras(regras)).size).toBe(2);
    expect(contarAcessos(regras)).toEqual([
      { caminho: '/C/{id}', operacoes: 'read', acessos: 3 },
      { caminho: '/C/{id}', operacoes: 'write', acessos: 0 },
    ]);
    expect(() => contarAcessos('match /C/{id} { allow read: if true;')).toThrow(/sem fechamento/);
  });
});

describe('montagem', () => {
  it('chave de cada match', () => {
    expect(chaveDoMatch('/Sistema/{id}')).toEqual({ chave: 'global/Sistema', versao: false });
    expect(chaveDoMatch('/Planos/{id}/Versoes/{v}')).toEqual({ chave: 'global/Planos', versao: true });
    expect(chaveDoMatch('/Empresas/{e}/Lojas/{l}')).toEqual({ chave: 'empresa/Lojas', versao: false });
    expect(chaveDoMatch('/Empresas/{e}/Uso/atual')).toEqual({ chave: 'empresa/Uso/atual', versao: false });
    expect(chaveDoMatch('/Empresas/{e}/Lojas/{l}/Vendas/{id}')).toEqual({ chave: 'loja/Vendas', versao: false });
    expect(chaveDoMatch('/{caminho=**}/Membros/{uid}')).toBeNull();
    expect(chaveDoMatch('/{caminho=**}/x/Membros/{uid}')).toBe('invalido');
    expect(chaveDoMatch('/Outra/{e}/Coisa/{id}')).toBe('invalido');
    expect(chaveDoMatch('/Empresas/{e}/Lojas/{l}/A/{b}/C/{d}')).toBe('invalido');
  });

  const minima = (fragmento: string, extra: Partial<EntradaDaMontagem> = {}): EntradaDaMontagem => ({
    declaracoes: [
      declararColecao('empresa', 'Coisas', { dono: 'mod' }),
      declararColecao('empresa', 'Reservas', { dono: 'plataforma', reservada: true }),
    ],
    esquemas: {
      'empresa/Coisas': {
        esquema: z.strictObject({ a: z.boolean() }),
        esquemaDaVersao: z.strictObject({ a: z.boolean() }),
      },
    },
    acoes: [['coisa.editar', { grupo: 'catalogo.editar' }]],
    comuns: 'function logado() { return request.auth != null; }',
    fragmentos: [{ dono: 'mod', arquivo: 'mod.rules', texto: fragmento }],
    tetoDoEstoque: 5,
    tetoDeLojasDoMembro: 2,
    ...extra,
  });
  const certo = [
    "match /Empresas/{e}/Coisas/{id} { allow write: if esquemaEmpresaCoisas(request.resource.data) && pode(m, 'coisa.editar', null); }",
    'match /Empresas/{e}/Coisas/{id}/Versoes/{v} { allow write: if esquemaVersaoEmpresaCoisas(request.resource.data); }',
  ].join('\n');

  it('monta sem problemas o caso certo, com a permissão trocada pelo grupo', () => {
    const m = montarRegras(minima(certo, { arquivoRaiz: ['Produtos'] }));
    expect(m.problemas).toEqual([]);
    expect(m.texto).toContain("temGrupoEmpresa(m, 'catalogo.editar')");
    expect(m.texto).toContain('match /Empresas/{e}/Reservas/{documento=**}');
    expect(m.texto).toContain('match /Produtos/{documento=**}');
    expect(m.texto).toContain('function esquemaVersaoEmpresaCoisas(d)');
  });

  it('acusa o que está fora do lugar', () => {
    const errado = [
      'match /Empresas/{e}/Outras/{id} { allow read: if true; }',
      'match /Empresas/{e}/Reservas/{id} { allow read: if true; }',
      'match /Outra/{e}/A/{b} { allow read: if true; }',
      "match /Empresas/{e}/Coisas/{id} { allow write: if pode(m, 'nada', null) && esquemaEmpresaNada(d); }",
      'match /Empresas/{e}/Coisas/{id} { allow read: if true; }',
      'function logado() { return true; }',
      'function x() { return get(/a) && get(/b) && get(/c) && get(/d) && get(/e) && get(/f); }',
      'function y() { return get(/g) && get(/h) && get(/i) && get(/j) && get(/k); }',
      'match /Empresas/{e}/Coisas/{id}/Versoes/{v} { allow read: if x() && y(); }',
      'function z(m) { return pode(m); }',
    ].join('\n');
    const problemas = montarRegras(
      minima(errado, {
        declaracoes: [...minima('').declaracoes, declararColecao('empresa', 'Alheias', { dono: 'outro' })],
      }),
    ).problemas.join('\n');
    expect(problemas).toContain('empresa/Outras não é uma coleção declarada');
    expect(problemas).toContain('empresa/Reservas é do dono plataforma');
    expect(problemas).toContain('caminho fora do modelo');
    expect(problemas).toContain('ação não declarada (nada)');
    expect(problemas).toContain('empresa/Coisas já tem regra');
    expect(problemas).toContain('função definida mais de uma vez: logado');
    expect(problemas).toContain('estrutura citada sem esquema: esquemaEmpresaNada');
    expect(problemas).toContain('11 acessos, acima de 10');
    expect(problemas).toContain('`pode` fora do formato');
    expect(problemas).toContain('empresa/Alheias: coleção declarada sem regra (dono outro)');
  });

  it('acusa a ação de um módulo de que o dono do trecho não depende (AF-23, F12-T07)', () => {
    const trecho = { dono: 'mod', arquivo: 'mod.rules', texto: certo, acoesVisiveis: new Set<string>() };
    expect(montarRegras({ ...minima(certo), fragmentos: [trecho] }).problemas).toEqual([
      'mod.rules: ação de um módulo fora do dono (coisa.editar)',
    ]);
    expect(acoesVisiveisDe('origens').has('edicao.editar')).toBe(true);
    expect(acoesVisiveisDe('origens').has('venda.editar')).toBe(false);
    expect(acoesVisiveisDe('relatorios').has('venda.verHistorico')).toBe(true);
    expect(acoesVisiveisDe('plataforma').has('equipe.gerirLojas')).toBe(true);
    expect(acoesVisiveisDe('plataforma').has('origem.editar')).toBe(false);
  });

  it('registra as conferências da auditoria com um acesso só (AF-15, F12-T02)', () => {
    const conferencias = [
      "function docDaAuditoriaDeCoisa(e, a) { return docNaEmpresa(e, 'Coisas', a.entidadeId); }",
      "function docDaAuditoriaDeVenda(e, a) { return docNaLoja(e, a.lojaId, 'Vendas', a.entidadeId); }",
      'function auditoriaDeVenda(a, doc) { return doc.versao == a.versao; }',
    ].join('\n');
    const r = funcoesDaAuditoria([{ arquivo: 'mod.rules', texto: conferencias }], ['Venda']);
    expect(r.problemas).toEqual([]);
    expect(r.entidades).toEqual(['Venda', 'Coisa']);
    expect(r.texto).toContain(
      "return a.entidade == 'Venda' ? docDaAuditoriaDeVenda(e, a)\n        : a.entidade == 'Coisa' ? docDaAuditoriaDeCoisa(e, a)\n        : null;",
    );
    expect(r.texto).toContain('caminho == null ? ehAdmin() : auditoriaDoDocumento(a, getAfter(caminho).data)');
    expect(r.texto).toContain(
      "a.entidade == 'Venda' ? auditoriaDeVenda(a, doc)\n        : entidadeGravadaNoLote(a, doc)",
    );
    expect(r.texto).not.toContain('auditoriaDeCoisa(a, doc)');
    expect(contarAcessos(`${r.texto}\nmatch /x/{id} { allow create: if conferenciaDaAuditoria(e, a); }`)).toEqual([
      { caminho: '/x/{id}', operacoes: 'create', acessos: 1 },
    ]);

    const erradas = [
      'function auditoriaDeVelha(e, a) { return true; }',
      'function auditoriaDeSolta(a, doc) { return true; }',
    ].join('\n');
    expect(funcoesDaAuditoria([{ arquivo: 'mod.rules', texto: erradas }], ['Nada']).problemas).toEqual([
      'mod.rules: auditoriaDeVelha(e, a) no formato antigo; use docDaAuditoriaDeVelha(e, a)',
      'auditoriaDeSolta(a, doc) sem docDaAuditoriaDeSolta(e, a)',
      'Nada: na frente da auditoria sem docDaAuditoriaDeNada(e, a)',
    ]);
  });

  it('mostra no cabeçalho o pior caso de cada lote de referência e acusa o que passa de 20 (RSK-24)', () => {
    const lote = (nome: string, n: number): LoteDeReferencia => ({
      nome,
      documentos: Array.from({ length: n }, () => ['/Empresas/{e}/Coisas/{id}', 'write'] as const),
    });
    const comLeitura = certo.replace('allow write: if ', 'allow write: if get(/a) && get(/b) && ');
    const m = montarRegras(minima(comLeitura, { lotes: [lote('pequeno', 3), lote('grande', 11)] }));
    expect(m.texto).toContain('//   pequeno: 6 de 20 (2 + 2 + 2)');
    expect(m.problemas).toEqual(['lote grande: 22 acessos, acima de 20']);
    const semRegra = montarRegras(minima(certo, { lotes: [{ nome: 'x', documentos: [['/Nada/{id}', 'create']] }] }));
    expect(semRegra.problemas).toEqual(['lote x: regra inexistente (/Nada/{id} create)']);
    expect(acessosDaRegra(m.acessos, '/Empresas/{e}/Coisas/{id}', 'write')).toBe(2);
  });
});

describe('firestore.rules', () => {
  it('está em dia com os esquemas, as ações e os trechos (npm run rules:gerar)', () => {
    const raiz = path.resolve(import.meta.dirname, '../..');
    const montagem = montarRegrasV2(raiz);
    expect(montagem.problemas).toEqual([]);
    const gravado = fs.readFileSync(path.join(raiz, ARQUIVO_DAS_REGRAS_V2), 'utf8').replace(/\r\n/g, '\n');
    expect(gravado === montagem.texto, 'firestore.rules desatualizado: rode npm run rules:gerar').toBe(true);
  });
});

describe('firestore.indexes.json (plano §5.4)', () => {
  const indices = JSON.parse(
    fs.readFileSync(path.resolve(import.meta.dirname, '../../firestore.indexes.json'), 'utf8'),
  ) as {
    indexes: { collectionGroup: string; fields: { fieldPath: string }[] }[];
    fieldOverrides: { collectionGroup: string; fieldPath: string; indexes: { queryScope: string }[] }[];
  };
  const camposDe = (colecao: string): string[] => {
    const declaracao = COLECOES_DECLARADAS.find((d) => d.nome === colecao && !d.documento);
    const esquema = declaracao && TODOS_OS_ESQUEMAS[chaveDaColecao(declaracao)]?.esquema;
    const d = esquema ? descreverEsquema(esquema) : null;
    return d?.tipo === 'objeto' ? Object.keys(d.campos) : [];
  };

  it('todo campo dos índices e das isenções existe no esquema da coleção', () => {
    const faltam = [
      ...indices.indexes.flatMap((i) => i.fields.map((f) => [i.collectionGroup, f.fieldPath] as const)),
      ...indices.fieldOverrides.map((o) => [o.collectionGroup, o.fieldPath] as const),
    ].filter(([c, f]) => !camposDe(c).includes(f));
    expect(faltam).toEqual([]);
  });

  it('o grupo de coleções de Membros.uid existe (sem ele, ninguém entra depois da virada)', () => {
    const uid = indices.fieldOverrides.find((o) => o.collectionGroup === 'Membros' && o.fieldPath === 'uid');
    expect(uid?.indexes.map((i) => i.queryScope)).toContain('COLLECTION_GROUP');
    expect(indices.indexes).toHaveLength(11);
    expect(indices.fieldOverrides.filter((o) => o.indexes.length === 0)).toHaveLength(22);
  });
});
