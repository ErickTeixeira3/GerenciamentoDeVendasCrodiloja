import { describe, expect, it } from 'vitest';

import { FORMATOS_DAS_COLECOES } from '@app/formatosDasColecoes';
import { COLECOES_DECLARADAS } from '@app/modulos';
import { criarRepositorioDoAdminV2 } from '@modulos/admin/publico/infra';
import { PLANO_INTERNO } from '@plataforma/assinatura/assinatura';
import { criarArmazenamentoEmMemoria } from '@plataforma/infra/adaptadores';
import { criarAutenticacaoEmMemoria } from '@plataforma/infra/auth/memoria';
import { criarRepositorioDeErrosApp } from '@plataforma/infra/errosApp/repositorio';
import { criarFonteEmMemoria } from '@plataforma/infra/fonteDeDados';
import { conferirFonteDeDados, criarConferenciaDeLeitura } from '@plataforma/infra/leituraConferida';
import { criarBancoEmMemoria } from '@plataforma/infra/unidadeDeTrabalho/memoria';
import {
  COLECAO_DE_AUDITORIA,
  COLECAO_DE_EMPRESAS,
  COLECAO_DE_ERROS,
  COLECAO_DE_PLANOS,
} from '@plataforma/modulo.dados';
import { erroApp, falha } from '@plataforma/dominio/erros';
import { chaveDaColecao, criarRegistroDeColecoes } from '@plataforma/registros/colecoes';

describe('admin v2: planos, situação, AcessoDaPlataforma e ErrosApp (F8-T08, F8-T12)', () => {
  it('cria/edita planos versionados, muda situação e plano da empresa e registra AcessoDaPlataforma', async () => {
    const agora = new Date('2026-12-17T14:00:00Z');
    const relogio = { agora: () => agora };
    const banco = criarBancoEmMemoria(relogio);
    banco.semear('Empresas/emp-1', {
      nome: 'Cliente A',
      documento: null,
      situacao: 'ativa',
      titularUid: 'u-tit',
      situacaoLojas: { principal: 'ativa' },
      assinatura: {
        planoId: 'interno',
        planoVersao: 1,
        limites: PLANO_INTERNO.limites,
        recursos: PLANO_INTERNO.recursos,
        testeAte: null,
        desde: agora,
      },
      formatoDosDados: 2,
      versao: 1,
      schemaVersao: 2,
      excluido: false,
      excluidoEm: null,
      excluidoPorUid: null,
    });

    const fonte = criarFonteEmMemoria(banco, criarRegistroDeColecoes(COLECOES_DECLARADAS));
    const errosRepo = criarRepositorioDeErrosApp({
      colecao: chaveDaColecao(COLECAO_DE_ERROS),
      leitor: fonte.leitorGlobal(),
      unidadeDeTrabalho: fonte.unidadeGlobal(),
      autenticacao: criarAutenticacaoEmMemoria([], { uid: 'u-admin', email: 'admin@teste.local', admin: true }),
      relogio,
      armazenamento: criarArmazenamentoEmMemoria(),
      appVersao: '0.0.0+test',
    });
    await errosRepo.registrar(new Error('Erro teste'), { rota: '/pdv' });

    let seq = 0;
    const repo = criarRepositorioDoAdminV2({
      // As operações do admin são da empresa: nenhuma abre uma loja (F14-T02, AF-48).
      fonteDeDados: {
        ...fonte,
        abrirSessao: (contexto) => {
          throw new Error(`o admin abriu a loja ${contexto.lojaId}`);
        },
      },
      errosApp: errosRepo,
      geradorDeId: { novoId: () => `id-${++seq}` },
      relogio,
      uid: () => 'u-admin',
      appVersao: '0.0.0+test',
      chaves: {
        empresas: chaveDaColecao(COLECAO_DE_EMPRESAS),
        planos: chaveDaColecao(COLECAO_DE_PLANOS),
        auditoria: chaveDaColecao(COLECAO_DE_AUDITORIA),
      },
    });

    const p1 = await repo.salvarPlano({
      id: 'pro',
      nome: 'Profissional',
      publico: true,
      limites: { lojas: 3, produtos: 500 },
      recursos: { lotes: true },
      testeDias: 14,
      ordem: 1,
    });
    expect(p1.ok).toBe(true);
    expect(banco.ler('Planos/pro/Versoes/1')?.['nome']).toBe('Profissional');

    const p2 = await repo.salvarPlano({
      id: 'pro',
      nome: 'Profissional Plus',
      publico: true,
      limites: { lojas: 5, produtos: 1000 },
      recursos: { lotes: true },
      testeDias: 14,
      ordem: 1,
    });
    expect(p2.ok && p2.valor.versao).toBe(2);
    expect(banco.ler('Planos/pro/Versoes/2')?.['nome']).toBe('Profissional Plus');

    expect((await repo.alterarSituacaoEmpresa('emp-1', 'suspensa')).ok).toBe(true);
    expect(banco.ler('Empresas/emp-1')?.['situacao']).toBe('suspensa');

    const altPlano = p2.ok ? await repo.alterarPlanoEmpresa('emp-1', p2.valor) : null;
    expect(altPlano?.ok).toBe(true);
    expect((banco.ler('Empresas/emp-1')?.['assinatura'] as Record<string, unknown>)?.['planoId']).toBe('pro');

    expect((await repo.registrarAcessoDaPlataforma('emp-1', 'x')).ok).toBe(false);
    expect((await repo.registrarAcessoDaPlataforma('emp-1', 'Suporte técnico #99')).ok).toBe(true);
    const aud = banco.ler('Empresas/emp-1/Auditoria/AcessoDaPlataforma-id-1-1');
    expect(aud?.['evento']).toBe('AcessoDaPlataforma');
    expect(aud?.['resumo']).toBe('Suporte técnico #99');

    const erros = await repo.listarErrosApp(10);
    expect(erros.ok && erros.valor.length).toBe(1);

    // F14-T05 (AF-51): a empresa que não existe é "documento.inexistente"; a leitura que falha volta com o motivo, e
    // não como acesso negado ou como um plano novo (antes, o plano sem leitura era regravado na versão 1).
    expect(await repo.alterarSituacaoEmpresa('nao-existe', 'suspensa')).toEqual(
      falha(erroApp('documento.inexistente')),
    );
    const semRede = erroApp('rede.indisponivel');
    const leitor = fonte.leitorGlobal();
    const offline = criarRepositorioDoAdminV2({
      fonteDeDados: {
        ...fonte,
        leitorGlobal: () => ({
          ...leitor,
          lerDocumento: async () => Promise.reject(semRede),
          consultarColecao: async () => Promise.reject(semRede),
        }),
      },
      errosApp: errosRepo,
      geradorDeId: { novoId: () => `id-${++seq}` },
      relogio,
      uid: () => 'u-admin',
      appVersao: '0.0.0+test',
      chaves: {
        empresas: chaveDaColecao(COLECAO_DE_EMPRESAS),
        planos: chaveDaColecao(COLECAO_DE_PLANOS),
        auditoria: chaveDaColecao(COLECAO_DE_AUDITORIA),
      },
    });
    const docsAntes = banco.caminhos().length;
    expect(await offline.listarEmpresas()).toEqual(falha(semRede));
    expect(await offline.listarPlanos()).toEqual(falha(semRede));
    expect(
      await offline.salvarPlano({
        id: 'pro',
        nome: 'Profissional',
        publico: true,
        limites: { lojas: 3, produtos: 500 },
        recursos: { lotes: true },
        testeDias: 14,
        ordem: 1,
      }),
    ).toEqual(falha(semRede));
    expect(await offline.alterarSituacaoEmpresa('emp-1', 'ativa')).toEqual(falha(semRede));
    expect(p2.ok && (await offline.alterarPlanoEmpresa('emp-1', p2.valor))).toEqual(falha(semRede));
    expect(banco.caminhos()).toHaveLength(docsAntes);
    expect(banco.ler('Planos/pro')?.['versao']).toBe(2);
  });

  it('o plano gravado por uma versão mais nova do app é só leitura (F15-T05.h; AF-78, plano §5.1)', async () => {
    const banco = criarBancoEmMemoria();
    const fonte = criarFonteEmMemoria(banco, criarRegistroDeColecoes(COLECOES_DECLARADAS));
    const repo = criarRepositorioDoAdminV2({
      fonteDeDados: conferirFonteDeDados(fonte, criarConferenciaDeLeitura(FORMATOS_DAS_COLECOES)),
      errosApp: { listar: async () => falha(erroApp('acesso.negado')) },
      geradorDeId: { novoId: () => 'id-1' },
      relogio: { agora: () => new Date('2026-12-31T12:00:00Z') },
      uid: () => 'u-admin',
      appVersao: '0.0.0+test',
      chaves: {
        empresas: chaveDaColecao(COLECAO_DE_EMPRESAS),
        planos: chaveDaColecao(COLECAO_DE_PLANOS),
        auditoria: chaveDaColecao(COLECAO_DE_AUDITORIA),
      },
    });
    const plano = { id: 'pro', nome: 'Pro', publico: true, limites: {}, recursos: {}, testeDias: 0, ordem: 1 };
    expect((await repo.salvarPlano(plano)).ok).toBe(true);
    const novo = { ...banco.ler('Planos/pro'), schemaVersao: 9, campoNovo: 'x' };
    banco.semear('Planos/pro', novo);
    expect(await repo.salvarPlano({ ...plano, nome: 'Por cima' })).toMatchObject({
      ok: false,
      erro: { codigo: 'documento.versaoNova', detalhes: { id: 'pro', schemaVersao: 9 } },
    });
    expect(banco.ler('Planos/pro')).toEqual(novo);
    expect(banco.caminhos()).not.toContain('Planos/pro/Versoes/2');
  });
});
