// Repositório v2 das origens (F6-T02.d): o mesmo formato de tela do v1, gravando documentos v2 com auditoria.
import { describe, expect, it, vi } from 'vitest';

import { criarArmazenamentoDaSessao } from '@plataforma/aplicacao/armazenamentoLocal';
import type { RegistradorDeErros } from '@plataforma/aplicacao/registradorDeErros';
import { erroApp } from '@plataforma/dominio/erros';
import { criarArmazenamentoEmMemoria } from '@plataforma/infra/adaptadores';
import type { Leitor } from '@plataforma/infra/leitura';

import {
  criarContextoV2EmMemoria,
  DA_EMPRESA,
  DA_LOJA,
  erroDoEsquema,
  primeiraLista,
  valoresDe,
} from '../../../../tests/suporte/contextoV2';
import { COLECAO_DE_ORIGENS, ORIGENS } from '../colecoes';
import { ESQUEMAS_DAS_ORIGENS } from '../modulo.esquemas';
import { origensEmOrdem } from '../dominio/origem';
import { criarRepositoriosDeOrigensV2 } from './repositoriosV2';

function preparar() {
  const tudo = criarContextoV2EmMemoria([COLECAO_DE_ORIGENS]);
  return { ...tudo, repos: criarRepositoriosDeOrigensV2(tudo.ctx) };
}

describe('origens v2', () => {
  it('cria, edita, troca o depósito e exclui; cada escrita com versão e auditoria', async () => {
    const { banco, repos } = preparar();
    const criada = await repos.origens.criar('Feira de Ação', 'd1');
    if (!criada.ok) throw new Error(criada.erro.codigo);
    const caminho = `${DA_LOJA}/Origens/${criada.valor.id}`;
    expect(banco.ler(caminho)).toMatchObject({
      nome: 'Feira de Ação',
      nomeBusca: 'feira de acao',
      depositoId: 'd1',
      versao: 1,
    });
    expect(erroDoEsquema(ESQUEMAS_DAS_ORIGENS, ORIGENS, banco.ler(caminho))).toBeNull();

    expect(await repos.origens.atualizar(criada.valor.id, 'Feira 2')).toEqual({ ok: true, valor: undefined });
    expect(await repos.origens.definirDeposito(criada.valor.id, '')).toEqual({ ok: true, valor: undefined });
    expect(await repos.origens.excluir(criada.valor.id)).toEqual({ ok: true, valor: undefined });
    expect(banco.ler(caminho)).toMatchObject({ nome: 'Feira 2', depositoId: null, excluido: true, versao: 4 });
    expect(erroDoEsquema(ESQUEMAS_DAS_ORIGENS, ORIGENS, banco.ler(caminho))).toBeNull();
    const auditorias = banco.caminhos().filter((c) => c.startsWith(`${DA_EMPRESA}/Auditoria/`));
    expect(auditorias.map((c) => c.split('/').pop())).toEqual(
      [1, 2, 3, 4].map((n) => `Origem-${criada.valor.id}-${n}`),
    );
    expect(banco.ler(`${DA_EMPRESA}/Auditoria/Origem-${criada.valor.id}-2`)).toMatchObject({
      lojaId: 'loja1',
      acao: 'editar',
      alteracoes: { nome: { antes: 'Feira de Ação', depois: 'Feira 2' } },
    });
  });

  it('F11-T07.a: na exclusão do depósito, desliga no lote dela só as origens ativas ligadas a ele', async () => {
    const { banco, ctx, repos } = preparar();
    const ids: string[] = [];
    for (const [nome, deposito] of [
      ['A', 'd1'],
      ['B', 'd1'],
      ['C', 'd2'],
      ['D', 'd1'],
    ] as const) {
      const r = await repos.origens.criar(nome, deposito);
      if (!r.ok) throw new Error(r.erro.codigo);
      ids.push(r.valor.id);
    }
    await repos.origens.excluir(ids[3] as string);
    const antes = banco.caminhos().map((c) => [c, banco.ler(c)]);
    const escrever = await repos.paraOEstoque.preparar('d1');
    expect(banco.caminhos().map((c) => [c, banco.ler(c)])).toEqual(antes);
    const lote = ctx.unidadeDeTrabalho.lote();
    escrever(lote);
    const envio = lote.enviar();
    if (!envio.ok) throw new Error(envio.erro.codigo);
    expect(await envio.valor.noServidor).toEqual({ ok: true, valor: undefined });
    expect(ids.map((id) => banco.ler(`${DA_LOJA}/Origens/${id}`)?.['depositoId'])).toEqual([null, null, 'd2', 'd1']);
    expect(banco.ler(`${DA_EMPRESA}/Auditoria/Origem-${ids[0]}-2`)).toMatchObject({
      acao: 'editar',
      alteracoes: { depositoId: { antes: 'd1', depois: null } },
    });
    expect(banco.ler(`${DA_EMPRESA}/Auditoria/Origem-${ids[2]}-2`)).toBeNull();
  });

  it('a tela recebe as entidades, excluídas inclusive, e mostra só as ativas, ordenadas', async () => {
    const { repos } = preparar();
    await repos.origens.criar('Zeta');
    const a = await repos.origens.criar('alfa', 'd2');
    if (!a.ok) throw new Error(a.erro.codigo);
    const b = await repos.origens.criar('Beta');
    if (!b.ok) throw new Error(b.erro.codigo);
    await repos.origens.excluir(b.valor.id);
    // F13-T01: o listener entrega as entidades (excluídas inclusive); desde a F13-T06, as telas as ordenam com
    // `origensEmOrdem` (antes, o conversor `origensParaTelaV1` da `ui`, com a lista completa à parte).
    const origens = await primeiraLista(valoresDe(repos.origens.ouvir));
    expect(origens.map((o) => [o.nome, o.depositoId, o.excluido])).toEqual([
      ['Zeta', null, false],
      ['alfa', 'd2', false],
      ['Beta', null, true],
    ]);
    expect(origensEmOrdem(origens).map((o) => [o.nome, o.depositoId])).toEqual([
      ['alfa', 'd2'],
      ['Zeta', null],
    ]);
    expect(origens).toHaveLength(3);
  });

  it('editar o que não está no cache: documento.inexistente, sem gravar nada', async () => {
    const { banco, repos } = preparar();
    expect(await repos.origens.atualizar('nao-existe', 'X')).toMatchObject({
      ok: false,
      erro: { codigo: 'documento.inexistente' },
    });
    expect(banco.caminhos()).toEqual([]);
  });

  // F11-T05 (AF-06): na carga quente, o erro da conferência da contagem não para a tela e vai para o `ErrosApp`.
  it('carga quente: o erro da conferência da contagem vai para o ErrosApp, com a coleção, e a tela segue', async () => {
    const { ctx } = criarContextoV2EmMemoria([COLECAO_DE_ORIGENS]);
    const armazenamento = criarArmazenamentoDaSessao(criarArmazenamentoEmMemoria(), {
      uid: 'u1',
      empresaId: ctx.empresaId,
      lojaId: ctx.lojaId,
    });
    armazenamento.gravarJson('sync', ORIGENS.replace(/[^a-zA-Z0-9_-]/g, '_'), { ultimaSyncMs: 1 });
    const semContagem = erroApp('rede.indisponivel');
    const leitor: Leitor = { ...ctx.leitor, contarColecao: () => Promise.reject(semContagem) };
    const registrar = vi.fn<RegistradorDeErros['registrar']>(() => Promise.resolve());
    const repos = criarRepositoriosDeOrigensV2({ ...ctx, leitor, armazenamento, errosApp: { registrar } });
    const aoFalhar = vi.fn<(erro: unknown) => void>();
    const parar = valoresDe(repos.origens.ouvir)(() => undefined, aoFalhar);
    await vi.waitFor(() => expect(registrar).toHaveBeenCalledOnce());
    expect(registrar).toHaveBeenCalledWith(semContagem, {
      empresaId: ctx.empresaId,
      lojaId: ctx.lojaId,
      contexto: { tipo: 'sync.incremental', colecao: ORIGENS },
    });
    expect(aoFalhar).not.toHaveBeenCalled();
    parar();
  });
});
