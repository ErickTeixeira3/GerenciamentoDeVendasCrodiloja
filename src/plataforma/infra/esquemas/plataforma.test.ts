// Esquemas v2 da plataforma (F6-T01.a; plano §5.1, §5.2): o contrato de cada coleção, os blocos comuns e as
// declarações com o manifesto de esquemas (todas conferidas, as reservadas sem esquema).
import { describe, expect, it } from 'vitest';

import {
  CONTADOR_NEUTRO,
  conferirContratoDoEsquema,
  INSTANTE_NEUTRO,
  METADADOS_NEUTROS,
  REGISTRO_NEUTRO,
} from '../../../../tests/suporte/esquemas';
import { COLECAO_DE_PLANOS, COLECOES_DA_PLATAFORMA, COLECOES_RESERVADAS } from '../../modulo.dados';
import { ESQUEMAS_DA_PLATAFORMA } from '../../modulo.esquemas';
import {
  chaveDaColecao,
  conferirColecoes,
  conferirEsquemas,
  criarManifestoDeEsquemas,
  criarRegistroDeColecoes,
  declararColecao,
} from '../../registros/colecoes';
import { AJUSTE, DIA, ehInstante, enumAberto, ID, MES, valoresConhecidos } from './base';
import {
  ESQUEMA_DA_AUDITORIA,
  ESQUEMA_DA_EMPRESA,
  ESQUEMA_DA_LOJA,
  ESQUEMA_DA_MIGRACAO,
  ESQUEMA_DA_VERSAO_DO_PLANO,
  ESQUEMA_DO_CONVITE,
  ESQUEMA_DO_ERRO_DO_APP,
  ESQUEMA_DO_MEMBRO,
  ESQUEMA_DO_PLANO,
  ESQUEMA_DO_SISTEMA_APP,
  ESQUEMA_DO_USO_ATUAL,
  ESQUEMA_DO_USO_DO_MES,
  ESQUEMA_DO_USUARIO,
  ESQUEMA_DOS_ALERTAS,
  CONVERSOES_DOS_ALERTAS,
} from './plataforma';

const SEM_LIMITES = { lojas: null, produtos: null, depositos: null, membros: null, fotos: null, vendasMes: null };
const PLANO = {
  ...METADADOS_NEUTROS,
  nome: 'Interno',
  publico: false,
  limites: SEM_LIMITES,
  recursos: {},
  testeDias: 0,
  ordem: 0,
};

describe('blocos dos esquemas v2', () => {
  it('ids, datas, instantes e o ajuste', () => {
    expect(ID.safeParse('crodiloja').success).toBe(true);
    for (const ruim of ['', 'a/b', '.', '..']) expect(ID.safeParse(ruim).success).toBe(false);
    expect(DIA.safeParse('2026-12-14').success).toBe(true);
    expect(DIA.safeParse('2026-13-01').success).toBe(false);
    expect(MES.safeParse('2026-12').success).toBe(true);
    expect(MES.safeParse('2026-1').success).toBe(false);
    expect(ehInstante(new Date())).toBe(true);
    expect(ehInstante(new Date('x'))).toBe(false);
    expect(ehInstante({ toDate: () => new Date() })).toBe(true);
    expect(ehInstante(INSTANTE_NEUTRO)).toBe(true);
    expect(ehInstante('2026-12-14')).toBe(false);
    expect(AJUSTE.safeParse({ modo: 'percentual', bp: 500 }).success).toBe(true);
    expect(AJUSTE.safeParse({ modo: 'valor', centavos: 200 }).success).toBe(true);
    expect(AJUSTE.safeParse({ modo: 'valor', centavos: 1.5 }).success).toBe(false);
    expect(AJUSTE.safeParse({ modo: 'percentual', bp: 500, centavos: 1 }).success).toBe(false);
  });

  it('enum aberto: lê qualquer texto e guarda os valores conhecidos', () => {
    const situacao = enumAberto(['ativa', 'cancelada']);
    expect(situacao.safeParse('devolvida').success).toBe(true);
    expect(situacao.safeParse('').success).toBe(false);
    expect(valoresConhecidos(situacao)).toEqual(['ativa', 'cancelada']);
    expect(valoresConhecidos(ID)).toBeNull();
  });
});

describe('esquemas v2 da plataforma (contrato)', () => {
  it('Sistema/app', () => {
    conferirContratoDoEsquema(
      ESQUEMA_DO_SISTEMA_APP,
      { ...METADADOS_NEUTROS, versaoMinimaApp: '0.0.0+8103bb8', manutencao: { ativa: false, mensagem: '' } },
      { versaoMinimaApp: 1, manutencao: { ativa: 'nao', mensagem: '' }, versao: 0 },
    );
  });

  it('Planos e as versões', () => {
    conferirContratoDoEsquema(ESQUEMA_DO_PLANO, PLANO, {
      limites: { ...SEM_LIMITES, produtos: -1 },
      recursos: { lotes: 'sim' },
      testeDias: 1.5,
    });
    conferirContratoDoEsquema(
      ESQUEMA_DA_VERSAO_DO_PLANO,
      { ...PLANO, vigenteDesde: INSTANTE_NEUTRO },
      { vigenteDesde: 'ontem' },
    );
    expect(ESQUEMA_DO_PLANO.safeParse({ ...PLANO, limites: { produtos: null } }).success).toBe(false);
  });

  it('Usuarios', () => {
    conferirContratoDoEsquema(
      ESQUEMA_DO_USUARIO,
      { ...METADADOS_NEUTROS, nome: 'Fulana', ultimoContexto: null, preferencias: {}, aceites: [] },
      { ultimoContexto: { empresaId: 'a/b', lojaId: 'principal' }, aceites: [{ documento: 'termos' }] },
    );
  });

  it('ErrosApp', () => {
    conferirContratoDoEsquema(
      ESQUEMA_DO_ERRO_DO_APP,
      {
        ...REGISTRO_NEUTRO,
        empresaId: 'crodiloja',
        lojaId: null,
        appVersao: '0.0.0+8103bb8',
        rota: '/e/crodiloja/l/principal/pdv',
        mensagem: 'x',
        pilha: '',
        contexto: {},
      },
      { pilha: 'x'.repeat(8193), em: 'agora' },
    );
  });

  it('Migracoes', () => {
    conferirContratoDoEsquema(
      ESQUEMA_DA_MIGRACAO,
      {
        ...METADADOS_NEUTROS,
        migracao: 'M001',
        empresaId: 'crodiloja',
        ambiente: 'emulator',
        executadaEm: INSTANTE_NEUTRO,
        executadaPor: 'uid-1',
        status: 'simulada',
        contagens: { Produtos: 182 },
        backup: null,
        verificacao: null,
      },
      { contagens: { Produtos: -1 } },
    );
  });

  it('Empresas', () => {
    conferirContratoDoEsquema(
      ESQUEMA_DA_EMPRESA,
      {
        ...METADADOS_NEUTROS,
        nome: 'Crodiloja',
        documento: null,
        situacao: 'ativa',
        assinatura: {
          planoId: 'interno',
          planoVersao: 1,
          limites: SEM_LIMITES,
          recursos: {},
          testeAte: null,
          desde: INSTANTE_NEUTRO,
        },
        titularUid: 'uid-1',
        situacaoLojas: { principal: 'ativa' },
        formatoDosDados: 2,
      },
      { nome: '', situacaoLojas: { 'a/b': 'ativa' }, formatoDosDados: 0 },
    );
  });

  it('Lojas', () => {
    conferirContratoDoEsquema(
      ESQUEMA_DA_LOJA,
      {
        ...METADADOS_NEUTROS,
        nome: 'Principal',
        situacao: 'ativa',
        localizacao: { pais: 'BR', moeda: 'BRL', idioma: 'pt-BR', fusoHorario: 'America/Sao_Paulo' },
        marca: { logo: null, tema: 'padrao' },
      },
      { localizacao: { pais: 'Brasil', moeda: 'BRL', idioma: 'pt-BR', fusoHorario: 'America/Sao_Paulo' } },
    );
  });

  it('Membros e Convites', () => {
    const papeis = { papelEmpresa: null, lojas: { principal: 'vendedor' } };
    conferirContratoDoEsquema(
      ESQUEMA_DO_MEMBRO,
      {
        ...METADADOS_NEUTROS,
        uid: 'uid-2',
        nome: 'Vendedora',
        ...papeis,
        permissoes: { empresa: [], lojas: { principal: ['pdv.vender'] } },
        ativo: true,
      },
      { ativo: 'sim', permissoes: { empresa: 'tudo', lojas: {} } },
    );
    conferirContratoDoEsquema(
      ESQUEMA_DO_CONVITE,
      { ...METADADOS_NEUTROS, email: 'x@teste.local', ...papeis, situacao: 'pendente', expiraEm: INSTANTE_NEUTRO },
      { expiraEm: null },
    );
  });

  it('Uso/atual e Uso/{mês}: só inteiros não negativos', () => {
    conferirContratoDoEsquema(
      ESQUEMA_DO_USO_ATUAL,
      { ...CONTADOR_NEUTRO, lojas: 1, produtos: 182, depositos: 3, membros: 2, fotos: 0 },
      { produtos: -1, ultimaOperacao: '' },
    );
    conferirContratoDoEsquema(ESQUEMA_DO_USO_DO_MES, { ...CONTADOR_NEUTRO, vendas: 10 }, { vendas: 0.5 });
  });

  it('Auditoria: a da venda e a do log migrado', () => {
    const venda = {
      ...REGISTRO_NEUTRO,
      entidade: 'Venda',
      entidadeId: 'v1',
      lojaId: 'principal',
      acao: 'CRIACAO',
      evento: 'VendaRegistrada',
      versao: 1,
      appVersao: '0.0.0+8103bb8',
      origem: 'app',
      resumo: 'Venda de 2 itens',
      alteracoes: null,
      estoqueDelta: [{ varianteId: 'p1', depositoId: 'd1', loteId: null, delta: -2 }],
      dia: '2026-12-14',
    };
    conferirContratoDoEsquema(ESQUEMA_DA_AUDITORIA, venda, {
      versao: 0,
      estoqueDelta: [{ varianteId: 'p1', depositoId: 'd1', loteId: null, delta: 0.5 }],
      dia: '2026-12-32',
    });
    expect(
      ESQUEMA_DA_AUDITORIA.safeParse({ ...venda, versao: null, origem: 'migracao', estoqueDelta: null, dia: null })
        .success,
    ).toBe(true);
  });

  it('Configuracoes/alertas', () => {
    conferirContratoDoEsquema(
      ESQUEMA_DOS_ALERTAS,
      { ...METADADOS_NEUTROS, validade: { ativo: false, diasAntecedencia: 30 } },
      { validade: { ativo: false } },
    );
    // E-27 (F14-T06): na schemaVersao 3, o `estoqueMinimo` opcional liga o aviso de reposição; a 2 vira 3 na leitura.
    conferirContratoDoEsquema(
      ESQUEMA_DOS_ALERTAS,
      {
        ...METADADOS_NEUTROS,
        schemaVersao: 3,
        validade: { ativo: false, diasAntecedencia: 30 },
        estoqueMinimo: { ativo: true },
      },
      { estoqueMinimo: { ativo: true, dias: 3 } },
    );
    expect(CONVERSOES_DOS_ALERTAS[2]({ ...METADADOS_NEUTROS })).toEqual({ ...METADADOS_NEUTROS, schemaVersao: 3 });
  });
});

describe('declarações da plataforma', () => {
  it('passam na conferência e montam o registro; o manifesto tem esquema para cada uma, menos as reservadas', () => {
    expect(conferirColecoes(COLECOES_DA_PLATAFORMA)).toEqual([]);
    expect(() => criarRegistroDeColecoes(COLECOES_DA_PLATAFORMA)).not.toThrow();
    expect(conferirEsquemas(COLECOES_DA_PLATAFORMA, ESQUEMAS_DA_PLATAFORMA)).toEqual([]);
    expect(Object.keys(ESQUEMAS_DA_PLATAFORMA)).toHaveLength(13);
    expect(ESQUEMAS_DA_PLATAFORMA[chaveDaColecao(COLECAO_DE_PLANOS)]?.esquemaDaVersao).toBe(ESQUEMA_DA_VERSAO_DO_PLANO);
    expect(COLECOES_RESERVADAS.map((d) => d.nome)).toEqual([
      'Clientes',
      'Fornecedores',
      'Lancamentos',
      'Papeis',
      'Inventarios',
      'Caixas',
    ]);
  });

  it('conferirEsquemas aponta reservada com esquema, coleção sem esquema e esquema sem declaração', () => {
    const [clientes] = COLECOES_RESERVADAS;
    const declaracoes = [clientes!, declararColecao('global', 'Teste', { dono: 'plataforma' })];
    const esquemas = {
      'empresa/Clientes': { esquema: ESQUEMA_DO_PLANO },
      'global/Outra': { esquema: ESQUEMA_DO_PLANO },
    };
    expect(conferirEsquemas(declaracoes, esquemas)).toEqual([
      'empresa/Clientes: reservada não tem esquema',
      'global/Teste: sem esquema',
      'global/Outra: esquema de coleção não declarada',
    ]);
  });

  it('conferirEsquemas exige que a coleção versionada (D-75) e o esquema da versão andem juntos', () => {
    const coisa = declararColecao('global', 'Coisa', { dono: 'plataforma' });
    const versionada = { ...coisa, versionada: true as const };
    const semVersao = { 'global/Coisa': { esquema: ESQUEMA_DO_PLANO } };
    const comVersao = { 'global/Coisa': { esquema: ESQUEMA_DO_PLANO, esquemaDaVersao: ESQUEMA_DA_VERSAO_DO_PLANO } };
    expect(conferirEsquemas([coisa], semVersao)).toEqual([]);
    expect(conferirEsquemas([versionada], comVersao)).toEqual([]);
    expect(conferirEsquemas([versionada], semVersao)).toEqual(['global/Coisa: versionada sem esquema da versão']);
    expect(conferirEsquemas([coisa], comVersao)).toEqual(['global/Coisa: esquema da versão sem ser versionada']);
  });
});

describe('criarManifestoDeEsquemas', () => {
  it('usa a chave da declaração e recusa a mesma declaração duas vezes', () => {
    const manifesto = criarManifestoDeEsquemas([[COLECAO_DE_PLANOS, { esquema: ESQUEMA_DO_PLANO }]]);
    expect(Object.keys(manifesto)).toEqual([chaveDaColecao(COLECAO_DE_PLANOS)]);
    expect(Object.isFrozen(manifesto)).toBe(true);
    expect(() =>
      criarManifestoDeEsquemas([
        [COLECAO_DE_PLANOS, { esquema: ESQUEMA_DO_PLANO }],
        [COLECAO_DE_PLANOS, { esquema: ESQUEMA_DO_PLANO }],
      ]),
    ).toThrow('esquema declarado mais de uma vez');
  });
});
