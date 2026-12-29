import { describe, expect, it } from 'vitest';

import { erroApp, falha, sucesso } from '@plataforma/dominio/erros';

import {
  COLECAO_DE_AUDITORIA,
  COLECAO_DE_CONVITES,
  COLECAO_DE_LOJAS,
  COLECAO_DE_MEMBROS,
  COLECAO_DO_USO_ATUAL,
  COLECAO_DO_USO_DO_MES,
} from '@plataforma/modulo.dados';
import { chaveDaColecao, criarRegistroDeColecoes } from '@plataforma/registros/colecoes';
import { SEM_LIMITES } from '@plataforma/aplicacao/limites';
import { criarContadorDeUsoV2 } from '@plataforma/infra/contadorDeUso';
import { criarFonteEmMemoria } from '@plataforma/infra/fonteDeDados';
import { criarContadoresV2 } from '@plataforma/infra/repositorioBaseV2';
import { criarBancoEmMemoria } from '@plataforma/infra/unidadeDeTrabalho/memoria';

import { criarAceiteDeConvitePublico, criarRepositorioDeEquipeV2 } from './repositoriosV2';

const CHAVES = {
  membros: chaveDaColecao(COLECAO_DE_MEMBROS),
  convites: chaveDaColecao(COLECAO_DE_CONVITES),
  lojas: chaveDaColecao(COLECAO_DE_LOJAS),
};
const AUDITORIA = chaveDaColecao(COLECAO_DE_AUDITORIA);
const USO_ATUAL = chaveDaColecao(COLECAO_DO_USO_ATUAL);
const USO_MES = chaveDaColecao(COLECAO_DO_USO_DO_MES);
const ACEITAR = () => sucesso(undefined);

describe('equipe/infra/repositoriosV2 (F8-T01 e F8-T11)', () => {
  it('cria, edita, desativa membro atualizando Uso/atual e permite fluxo completo de convite', async () => {
    const agora = new Date('2026-12-17T14:00:00Z');
    const relogio = { agora: () => agora };
    const banco = criarBancoEmMemoria(relogio);
    banco.semear('Empresas/emp-1/Uso/atual', { lojas: 1, produtos: 0, depositos: 1, membros: 1, fotos: 0 });
    const colecoes = criarRegistroDeColecoes([
      COLECAO_DE_MEMBROS,
      COLECAO_DE_CONVITES,
      COLECAO_DE_LOJAS,
      COLECAO_DE_AUDITORIA,
      COLECAO_DO_USO_ATUAL,
      COLECAO_DO_USO_DO_MES,
    ]);
    const fonte = criarFonteEmMemoria(banco, colecoes);
    const sessao = fonte.abrirSessao({ empresaId: 'emp-1', lojaId: 'principal' });
    let seq = 0;
    const geradorDeId = { novoId: () => `id-${++seq}` };
    const contadorDeUso = criarContadorDeUsoV2({
      usoAtual: criarContadoresV2(USO_ATUAL),
      usoDoMes: criarContadoresV2(USO_MES),
      fusoHorario: 'America/Sao_Paulo',
    });

    const repo = criarRepositorioDeEquipeV2(
      {
        leitor: sessao.leitor,
        unidadeDeTrabalho: sessao.unidadeDeTrabalho,
        geradorDeId,
        relogio,
        uid: () => 'u-titular',
        appVersao: '0.0.0+test',
        auditoria: AUDITORIA,
        empresaId: 'emp-1',
        lojaId: 'principal',
        contadorDeUso,
        limites: SEM_LIMITES,
      },
      CHAVES,
    );

    const r1 = await repo.salvarMembro(
      { uid: 'u-vend', nome: 'Carlos', papelEmpresa: null, lojas: { principal: 'vendedor' }, ativo: true },
      ACEITAR,
    );
    expect(r1.ok).toBe(true);
    expect(banco.ler('Empresas/emp-1/Uso/atual')?.['membros']).toBe(2);

    const listados = await repo.listarMembros();
    expect(listados.ok).toBe(true);
    expect(listados.ok ? listados.valor : []).toHaveLength(1);

    // A conferência recebe os membros lidos na transação; a recusa volta como está e não grava nada (F12-T03)
    const vistos: string[] = [];
    const recusa = await repo.salvarMembro(
      { uid: 'u-vend', nome: 'Carlos', papelEmpresa: null, lojas: { principal: 'vendedor' }, ativo: false },
      (membros) => {
        vistos.push(...membros.map((m) => `${m.uid}:${m.ativo ? 'ativo' : 'inativo'}`));
        return falha(erroApp('equipe.lojaSemGestor'));
      },
    );
    expect(recusa).toEqual(falha(erroApp('equipe.lojaSemGestor')));
    expect(vistos).toEqual(['u-vend:ativo']);
    expect(banco.ler('Empresas/emp-1/Membros/u-vend')?.['ativo']).toBe(true);
    expect(banco.ler('Empresas/emp-1/Uso/atual')?.['membros']).toBe(2);

    // Desativar devolve 1 unidade de membros, com a ação "desativar" na auditoria
    const r2 = await repo.salvarMembro(
      { uid: 'u-vend', nome: 'Carlos', papelEmpresa: null, lojas: { principal: 'vendedor' }, ativo: false },
      ACEITAR,
    );
    expect(r2.ok).toBe(true);
    expect(banco.ler('Empresas/emp-1/Uso/atual')?.['membros']).toBe(1);
    expect(banco.ler('Empresas/emp-1/Auditoria/Membro-u-vend-2')?.['acao']).toBe('desativar');

    // O uid vazio é recusado antes de ler
    expect(
      await repo.salvarMembro({ uid: ' ', nome: '', papelEmpresa: null, lojas: {}, ativo: true }, ACEITAR),
    ).toEqual(falha(erroApp('dados.invalidos')));

    // Criar e aceitar convite
    const conv = await repo.criarConvite({
      email: 'convidado@teste.local',
      papelEmpresa: null,
      lojas: { principal: 'vendedor' },
    });
    expect(conv.ok).toBe(true);
    if (!conv.ok) return;

    // Como a composição (F14-T02, AF-48): a sessão da empresa, sem loja, e o contador sem o fuso de uma loja.
    const contadorDaEmpresa = criarContadorDeUsoV2({
      usoAtual: criarContadoresV2(USO_ATUAL),
      usoDoMes: criarContadoresV2(USO_MES),
    });
    const publico = criarAceiteDeConvitePublico({
      abrirEmpresa: (empresaId) => ({ ...fonte.abrirEmpresa(empresaId), contadorDeUso: contadorDaEmpresa }),
      gravacao: { geradorDeId, uid: () => 'u-novo', appVersao: '0.0.0+test', auditoria: AUDITORIA },
      relogio,
      chaves: { membros: CHAVES.membros, convites: CHAVES.convites },
    });

    const lido = await publico.lerConvite('emp-1', conv.valor.id);
    expect(lido.ok && lido.valor?.email).toBe('convidado@teste.local');

    const aceito = await publico.aceitarConvite(
      'emp-1',
      conv.valor,
      { uid: 'u-novo', email: 'convidado@teste.local' },
      'Novo Vendedor',
    );
    expect(aceito.ok).toBe(true);
    expect(banco.ler(`Empresas/emp-1/Convites/${conv.valor.id}`)?.['situacao']).toBe('aceito');
    expect(banco.ler('Empresas/emp-1/Membros/u-novo')?.['ativo']).toBe(true);
    expect(banco.ler('Empresas/emp-1/Uso/atual')?.['membros']).toBe(2);
    expect(banco.ler('Empresas/emp-1/Auditoria/Membro-u-novo-1')?.['alteracoes']).toEqual({ conviteId: conv.valor.id });
  });

  it('listarLojas faz fallback para a loja atual quando a consulta da coleção de lojas é negada (gerente de loja)', async () => {
    const agora = new Date('2026-12-17T14:00:00Z');
    const relogio = { agora: () => agora };
    const banco = criarBancoEmMemoria(relogio);
    banco.semear('Empresas/emp-1/Lojas/filial', { nome: 'Filial Centro', situacao: 'ativa', excluido: false });
    const colecoes = criarRegistroDeColecoes([
      COLECAO_DE_MEMBROS,
      COLECAO_DE_CONVITES,
      COLECAO_DE_LOJAS,
      COLECAO_DE_AUDITORIA,
      COLECAO_DO_USO_ATUAL,
      COLECAO_DO_USO_DO_MES,
    ]);
    const fonte = criarFonteEmMemoria(banco, colecoes);
    const sessao = fonte.abrirSessao({ empresaId: 'emp-1', lojaId: 'filial' });
    const leitorRestrito = {
      ...sessao.leitor,
      consultarColecao: async (colecao: string, filtros: Parameters<typeof sessao.leitor.consultarColecao>[1]) => {
        if (colecao === CHAVES.lojas) throw erroApp('acesso.negado');
        return sessao.leitor.consultarColecao(colecao, filtros);
      },
    };
    const contadorDeUso = criarContadorDeUsoV2({
      usoAtual: criarContadoresV2(USO_ATUAL),
      usoDoMes: criarContadoresV2(USO_MES),
      fusoHorario: 'America/Sao_Paulo',
    });

    const repo = criarRepositorioDeEquipeV2(
      {
        leitor: leitorRestrito,
        unidadeDeTrabalho: sessao.unidadeDeTrabalho,
        geradorDeId: { novoId: () => 'id-1' },
        relogio,
        uid: () => 'u-ger-loja',
        appVersao: '0.0.0+test',
        auditoria: AUDITORIA,
        empresaId: 'emp-1',
        lojaId: 'filial',
        contadorDeUso,
        limites: SEM_LIMITES,
      },
      CHAVES,
    );

    const lojas = await repo.listarLojas();
    expect(lojas).toEqual({ ok: true, valor: [{ id: 'filial', nome: 'Filial Centro', situacao: 'ativa' }] });

    // F14-T05 (AF-51): só o acesso negado cai na loja atual. Sem rede, a falha volta com o motivo, e não como acesso
    // negado; e a loja atual que não pôde ser lida também.
    const semRede = erroApp('rede.indisponivel');
    const comLeitor = (leitor: typeof sessao.leitor) =>
      criarRepositorioDeEquipeV2(
        {
          leitor,
          unidadeDeTrabalho: sessao.unidadeDeTrabalho,
          geradorDeId: { novoId: () => 'id-1' },
          relogio,
          uid: () => 'u-ger-loja',
          appVersao: '0.0.0+test',
          auditoria: AUDITORIA,
          empresaId: 'emp-1',
          lojaId: 'filial',
          contadorDeUso,
          limites: SEM_LIMITES,
        },
        CHAVES,
      );
    const offline = comLeitor({
      ...sessao.leitor,
      consultarColecao: async () => Promise.reject(semRede),
      lerDocumento: async () => Promise.reject(semRede),
    });
    expect(await offline.listarLojas()).toEqual(falha(semRede));
    expect(await offline.listarMembros()).toEqual(falha(semRede));
    expect(await offline.listarConvites()).toEqual(falha(semRede));
    expect(
      await offline.salvarMembro({ uid: 'u-x', nome: '', papelEmpresa: null, lojas: {}, ativo: true }, ACEITAR),
    ).toEqual(falha(semRede));
    const convite = {
      id: 'c-1',
      empresaId: 'emp-1',
      email: 'a@teste.local',
      papelEmpresa: null,
      lojas: { filial: 'vendedor' as const },
      situacao: 'pendente' as const,
      criadoEm: relogio.agora(),
      expiraEm: new Date('2026-12-24T14:00:00Z'),
      versao: 1,
    };
    const docsAntes = banco.caminhos().length;
    expect(await offline.cancelarConvite(convite)).toEqual(falha(semRede));
    expect(banco.caminhos()).toHaveLength(docsAntes);
    expect(await comLeitor(leitorRestrito).cancelarConvite(convite)).toEqual(falha(erroApp('documento.inexistente')));
    const lojaAtualOffline = comLeitor({ ...leitorRestrito, lerDocumento: async () => Promise.reject(semRede) });
    expect(await lojaAtualOffline.listarLojas()).toEqual(falha(semRede));

    // O aceite público: sem rede, a leitura do convite e o aceite voltam com o motivo, sem gravar nada.
    const publico = criarAceiteDeConvitePublico({
      abrirEmpresa: (empresaId) => {
        const emp = fonte.abrirEmpresa(empresaId);
        return { ...emp, leitor: { ...emp.leitor, lerDocumento: async () => Promise.reject(semRede) }, contadorDeUso };
      },
      gravacao: {
        geradorDeId: { novoId: () => 'id-1' },
        uid: () => 'u-a',
        appVersao: '0.0.0+test',
        auditoria: AUDITORIA,
      },
      relogio,
      chaves: { membros: CHAVES.membros, convites: CHAVES.convites },
    });
    expect(await publico.lerConvite('emp-1', 'c-1')).toEqual(falha(semRede));
    expect(await publico.aceitarConvite('emp-1', convite, { uid: 'u-a', email: 'a@teste.local' }, 'Ana')).toEqual(
      falha(semRede),
    );
    expect(banco.caminhos()).toHaveLength(docsAntes);
  });

  it('com a loja (D-94, F12-T07), lista e relê na gravação só os membros e convites com papel nela', async () => {
    const relogio = { agora: () => new Date('2026-12-22T14:00:00Z') };
    const banco = criarBancoEmMemoria(relogio);
    banco.semear('Empresas/emp-1/Uso/atual', { lojas: 2, produtos: 0, depositos: 1, membros: 3, fotos: 0 });
    const membro = (uid: string, papelEmpresa: string | null, lojas: Record<string, string>) =>
      banco.semear(`Empresas/emp-1/Membros/${uid}`, { uid, nome: uid, papelEmpresa, lojas, ativo: true, versao: 1 });
    membro('u-titular', 'titular', {});
    membro('u-vend', null, { principal: 'vendedor' });
    membro('u-vend-filial', null, { filial: 'vendedor' });
    banco.semear('Empresas/emp-1/Convites/c-principal', { email: 'a@teste.local', lojas: { principal: 'vendedor' } });
    banco.semear('Empresas/emp-1/Convites/c-filial', { email: 'b@teste.local', lojas: { filial: 'vendedor' } });
    const colecoes = criarRegistroDeColecoes([
      COLECAO_DE_MEMBROS,
      COLECAO_DE_CONVITES,
      COLECAO_DE_LOJAS,
      COLECAO_DE_AUDITORIA,
      COLECAO_DO_USO_ATUAL,
      COLECAO_DO_USO_DO_MES,
    ]);
    const sessao = criarFonteEmMemoria(banco, colecoes).abrirSessao({ empresaId: 'emp-1', lojaId: 'principal' });
    const repo = criarRepositorioDeEquipeV2(
      {
        leitor: sessao.leitor,
        unidadeDeTrabalho: sessao.unidadeDeTrabalho,
        geradorDeId: { novoId: () => 'id-1' },
        relogio,
        uid: () => 'u-ger-loja',
        appVersao: '0.0.0+test',
        auditoria: AUDITORIA,
        empresaId: 'emp-1',
        lojaId: 'principal',
        contadorDeUso: criarContadorDeUsoV2({
          usoAtual: criarContadoresV2(USO_ATUAL),
          usoDoMes: criarContadoresV2(USO_MES),
          fusoHorario: 'America/Sao_Paulo',
        }),
        limites: SEM_LIMITES,
      },
      CHAVES,
    );
    const uids = (r: Awaited<ReturnType<typeof repo.listarMembros>>) => (r.ok ? r.valor.map((m) => m.uid) : []);

    expect(uids(await repo.listarMembros('principal'))).toEqual(['u-vend']);
    expect(uids(await repo.listarMembros())).toEqual(['u-titular', 'u-vend', 'u-vend-filial']);
    const convites = await repo.listarConvites('principal');
    expect(convites.ok ? convites.valor.map((c) => c.id) : []).toEqual(['c-principal']);

    const vistos: string[] = [];
    const novo = {
      uid: 'u-novo',
      nome: 'Novo',
      papelEmpresa: null,
      lojas: { principal: 'vendedor' as const },
      ativo: true,
    };
    const conferir = (membros: readonly { uid: string }[]) => {
      vistos.push(...membros.map((m) => m.uid));
      return sucesso(undefined);
    };
    expect(await repo.salvarMembro(novo, conferir, 'principal')).toEqual({ ok: true, valor: undefined });
    expect(vistos).toEqual(['u-vend']);
    expect(banco.ler('Empresas/emp-1/Membros/u-novo')?.['lojas']).toEqual({ principal: 'vendedor' });
    expect(banco.ler('Empresas/emp-1/Uso/atual')?.['membros']).toBe(4);
  });
});
