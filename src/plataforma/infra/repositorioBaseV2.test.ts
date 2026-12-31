// Base da gravação v2 (F6-T02.a): no layout `empresas`, os três tipos de documento saem como os esquemas do manifesto
// exigem (metadados, versão, auditoria `{Entidade}-{id}-{versao}`, `Versoes`, registros e contadores com
// `ultimaOperacao`), e o contador de uso soma no documento certo.
import { describe, expect, it } from 'vitest';

import { editarDoCache, gravarNoLote } from '../aplicacao/documentosV2';
import { sucesso } from '../dominio/erros';
import { COLECOES_DA_PLATAFORMA } from '../modulo.dados';
import { ESQUEMAS_DA_PLATAFORMA } from '../modulo.esquemas';
import { criarRegistroDeColecoes, type EsquemaDaColecao, type EsquemasDaColecao } from '../registros/colecoes';
import { criarCaminhos } from '../tenancy/caminhos';
import { criarGeradorSequencial, criarRelogioManual } from './adaptadores';
import { criarContadorDeUsoV2 } from './contadorDeUso';
import { formatoDeLeitura } from './esquemas/formato';
import { conferirLeitor, conferirUnidade, criarConferenciaDeLeitura } from './leituraConferida';
import { criarLeitorEmMemoria } from './leituraEmMemoria';
import { criarContadoresV2, criarEntidadesV2, criarRegistrosV2, type ContextoDaGravacaoV2 } from './repositorioBaseV2';
import { criarBancoEmMemoria, criarUnidadeDeTrabalhoEmMemoria } from './unidadeDeTrabalho/memoria';

const AGORA = new Date('2027-01-01T02:30:00Z'); // 23h30 de 31/12 em São Paulo
const CONTEXTO = { empresaId: 'crodiloja', lojaId: 'principal' };

const esquema = (chave: string, versao = false): EsquemaDaColecao => {
  const e = ESQUEMAS_DA_PLATAFORMA[chave];
  if (!e) throw new Error(chave);
  return versao ? (e.esquemaDaVersao as EsquemaDaColecao) : e.esquema;
};
const valido = (e: EsquemaDaColecao, dados: unknown) => {
  const r = e.safeParse(dados) as { success: boolean; error?: unknown };
  expect(r.success ? null : r.error).toBeNull(); // na falha, o erro do esquema aparece na diferença
};

function preparar() {
  const relogio = criarRelogioManual(AGORA);
  const banco = criarBancoEmMemoria(relogio);
  const caminhos = criarCaminhos({ tipo: 'empresas' }, CONTEXTO, criarRegistroDeColecoes(COLECOES_DA_PLATAFORMA));
  const uow = criarUnidadeDeTrabalhoEmMemoria(banco, caminhos);
  const ctx: ContextoDaGravacaoV2 = {
    leitor: criarLeitorEmMemoria(banco, caminhos),
    geradorDeId: criarGeradorSequencial(),
    uid: () => 'u1',
    appVersao: '0.0.0+teste',
    auditoria: 'empresa/Auditoria',
  };
  const gravar = async (montar: (l: ReturnType<typeof uow.lote>) => void) => {
    const lote = uow.lote();
    montar(lote);
    const envio = lote.enviar();
    if (!envio.ok) throw new Error(JSON.stringify(envio.erro));
    return envio.valor.noServidor;
  };
  return { banco, ctx, gravar, uow };
}

const PLANO = {
  nome: 'Interno',
  publico: false,
  limites: { lojas: null, produtos: null, depositos: null, membros: null, fotos: null, vendasMes: null },
  recursos: {},
  testeDias: 0,
  ordem: 0,
};

describe('gravação v2: entidade editável', () => {
  it('criar: metadados, versão 1, Versoes/1 e a auditoria, tudo dentro dos esquemas', async () => {
    const { banco, ctx, gravar } = preparar();
    const planos = criarEntidadesV2('global/Planos', ctx, { entidade: 'Plano', versionada: true, lojaId: null });
    let gravacao;
    await gravar((l) => {
      gravacao = planos.criar(l, PLANO, { acao: 'criar', resumo: 'Plano interno' }, 'interno');
    });
    expect(gravacao).toEqual({ id: 'interno', versao: 1, auditoriaId: 'Plano-interno-1' });
    const plano = banco.ler('Planos/interno');
    expect(plano).toMatchObject({ ...PLANO, versao: 1, schemaVersao: 2, criadoPorUid: 'u1', excluido: false });
    valido(esquema('global/Planos'), plano);
    valido(esquema('global/Planos', true), banco.ler('Planos/interno/Versoes/1'));
    const auditoria = banco.ler('Empresas/crodiloja/Auditoria/Plano-interno-1');
    expect(auditoria).toMatchObject({ entidade: 'Plano', acao: 'criar', versao: 1, lojaId: null, origem: 'app' });
    valido(esquema('empresa/Auditoria'), auditoria);
  });

  it('editar: só os campos, versão + 1, Versoes/2 com o estado completo e as alterações na auditoria', async () => {
    const { banco, ctx, gravar } = preparar();
    const planos = criarEntidadesV2('global/Planos', ctx, { entidade: 'Plano', versionada: true, lojaId: null });
    await gravar((l) => planos.criar(l, PLANO, { acao: 'criar' }, 'interno'));
    const anterior = banco.ler('Planos/interno');
    await gravar((l) => planos.editar(l, 'interno', anterior!, { nome: 'Interno 2', ordem: 0 }, { acao: 'editar' }));
    expect(banco.ler('Planos/interno')).toMatchObject({ nome: 'Interno 2', versao: 2 });
    const versao2 = banco.ler('Planos/interno/Versoes/2');
    expect(versao2).toMatchObject({ nome: 'Interno 2', publico: false, versao: 2 });
    valido(esquema('global/Planos', true), versao2);
    const auditoria = banco.ler('Empresas/crodiloja/Auditoria/Plano-interno-2');
    expect(auditoria).toMatchObject({
      acao: 'editar',
      alteracoes: { nome: { antes: 'Interno', depois: 'Interno 2' } },
    });
    valido(esquema('empresa/Auditoria'), auditoria);
  });

  it('excluir: lógico, com versão + 1; a entidade não versionada não grava Versoes; a loja vai na auditoria', async () => {
    const { banco, ctx, gravar } = preparar();
    const lojas = criarEntidadesV2('empresa/Lojas', ctx, { entidade: 'Loja', versionada: false, lojaId: 'principal' });
    const loja = {
      nome: 'Principal',
      situacao: 'ativa',
      localizacao: { pais: 'BR', moeda: 'BRL', idioma: 'pt-BR', fusoHorario: 'America/Sao_Paulo' },
      marca: { logo: null, tema: 'claro' },
    };
    await gravar((l) => lojas.criar(l, loja, { acao: 'criar' }, 'principal'));
    await gravar((l) =>
      lojas.excluir(l, 'principal', banco.ler('Empresas/crodiloja/Lojas/principal')!, { acao: 'excluir' }),
    );
    const excluida = banco.ler('Empresas/crodiloja/Lojas/principal');
    expect(excluida).toMatchObject({ excluido: true, excluidoEm: AGORA, excluidoPorUid: 'u1', versao: 2 });
    valido(esquema('empresa/Lojas'), excluida);
    expect(banco.caminhos().filter((c) => c.includes('/Versoes/'))).toEqual([]);
    expect(banco.ler('Empresas/crodiloja/Auditoria/Loja-principal-2')).toMatchObject({ lojaId: 'principal' });
  });

  it('recusa editar sem versão anterior e metadado vindo do caso de uso', () => {
    const { ctx } = preparar();
    const planos = criarEntidadesV2('global/Planos', ctx, { entidade: 'Plano', versionada: true, lojaId: null });
    const escritas = {
      criar: () => undefined,
      mesclar: () => undefined,
      atualizarParcial: () => undefined,
      incrementar: () => undefined,
    };
    expect(() => planos.editar(escritas, 'x', {}, { nome: 'B' }, { acao: 'editar' })).toThrow('sem versão válida');
    expect(() => planos.editar(escritas, 'x', { versao: 1 }, { versao: 9 }, { acao: 'editar' })).toThrow(
      'metadado versao',
    );
  });
});

describe('documento de uma versão mais nova do app (plano §5.1; AF-78)', () => {
  it('só leitura: editar e excluir falham com o motivo, no lote e na transação, e nada é gravado', async () => {
    const base = preparar();
    const { banco } = base;
    const conferencia = criarConferenciaDeLeitura({
      'global/Planos': formatoDeLeitura('global/Planos', ESQUEMAS_DA_PLATAFORMA['global/Planos'] as EsquemasDaColecao),
    });
    const uow = conferirUnidade(base.uow, conferencia, null);
    const ctx = { ...base.ctx, leitor: conferirLeitor(base.ctx.leitor, conferencia, null) };
    const planos = criarEntidadesV2('global/Planos', ctx, { entidade: 'Plano', versionada: true, lojaId: null });
    const novo = { ...PLANO, versao: 3, schemaVersao: 3, campoNovo: 'x' };
    banco.semear('Planos/p', novo);
    const recusa = { ok: false, erro: { codigo: 'documento.versaoNova', detalhes: { id: 'p', schemaVersao: 3 } } };

    expect(
      await editarDoCache(
        uow,
        planos,
        'p',
        (lote, a) => void planos.editar(lote, 'p', a, { nome: 'B' }, { acao: 'e' }),
      ),
    ).toMatchObject(recusa);
    expect(
      await uow.emTransacao(async (t) => {
        const anterior = await t.ler(planos.alvo('p'));
        planos.excluir(t, 'p', anterior ?? {}, { acao: 'excluir' });
        return sucesso(undefined);
      }),
    ).toMatchObject(recusa);
    expect(banco.ler('Planos/p')).toEqual(novo);
    expect(banco.caminhos()).toEqual(['Planos/p']);
  });

  it('um erro que não é do app continua sendo exceção', async () => {
    const { uow } = preparar();
    const montar = () => {
      throw new Error('bug');
    };
    await expect(gravarNoLote(uow, montar)).rejects.toThrow('bug');
  });
});

describe('gravação v2: registro e contadores', () => {
  it('registro só de criação, com uid, em e schemaVersao', async () => {
    const { banco, ctx, gravar } = preparar();
    const erros = criarRegistrosV2('global/ErrosApp', ctx);
    await gravar((l) =>
      erros.registrar(
        l,
        {
          empresaId: 'crodiloja',
          lojaId: 'principal',
          appVersao: '0.0.0+teste',
          rota: '/',
          mensagem: 'x',
          pilha: '',
          contexto: {},
        },
        'u1-2026-12-14-abc',
      ),
    );
    const erro = banco.ler('ErrosApp/u1-2026-12-14-abc');
    expect(erro).toMatchObject({ uid: 'u1', em: AGORA, schemaVersao: 2 });
    valido(esquema('global/ErrosApp'), erro);
  });

  it('contador de uso: cadastros em Uso/atual, vendas no mês do fuso da loja, com ultimaOperacao', async () => {
    const { banco, gravar } = preparar();
    const uso = criarContadorDeUsoV2({
      usoAtual: criarContadoresV2('empresa/Uso/atual'),
      usoDoMes: criarContadoresV2('empresa/Uso'),
      fusoHorario: 'America/Sao_Paulo',
    });
    banco.semear('Empresas/crodiloja/Uso/atual', { lojas: 1, produtos: 10, depositos: 2, membros: 3, fotos: 0 });
    await gravar((l) => {
      uso.contar(l, { recurso: 'produtos', quantidade: 1, em: AGORA, operacao: 'Produto-p1-1' });
      uso.contar(l, { recurso: 'vendasMes', quantidade: 1, em: AGORA, operacao: 'Venda-v1-1' });
    });
    await gravar((l) => uso.contar(l, { recurso: 'vendasMes', quantidade: 1, em: AGORA, operacao: 'Venda-v2-1' }));
    const atual = banco.ler('Empresas/crodiloja/Uso/atual');
    expect(atual).toMatchObject({ produtos: 11, ultimaOperacao: 'Produto-p1-1' });
    valido(esquema('empresa/Uso/atual'), atual);
    // 23h30 de 31/12 em São Paulo: ainda dezembro, mesmo que já seja janeiro em UTC.
    const mes = banco.ler('Empresas/crodiloja/Uso/2026-12');
    expect(mes).toMatchObject({ vendas: 2, ultimaOperacao: 'Venda-v2-1' });
    valido(esquema('empresa/Uso'), mes);
    expect(() => uso.contar({} as never, { recurso: 'clientes', quantidade: 1, em: AGORA, operacao: 'x' })).toThrow(
      'recurso sem limite',
    );
  });

  it('contador com mapa aninhado e extras', async () => {
    const { banco, gravar } = preparar();
    const contadores = criarContadoresV2('empresa/Uso');
    await gravar((l) => contadores.incrementar(l, '2026-11', { vendas: 2 }, 'Venda-a-1'));
    await gravar((l) => contadores.incrementar(l, '2026-11', { vendas: -1 }, 'Venda-a-2', {}));
    expect(banco.ler('Empresas/crodiloja/Uso/2026-11')).toMatchObject({ vendas: 1, schemaVersao: 2 });
  });
});
