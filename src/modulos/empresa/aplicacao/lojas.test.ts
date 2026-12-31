// Casos de uso das lojas (F15-T05.h; AF-75, DoD-15), em memória: a loja nova conta no limite do plano e entra na
// situação da empresa; a criação retomada não conta de novo; a última loja ativa não encerra. A recusa não grava nada.
import { describe, expect, it } from 'vitest';

import { erroApp, falha, sucesso } from '@plataforma/dominio/erros';
import { criarEntidadesV2 } from '@plataforma/infra/repositorioBaseV2';
import { COLECAO_DE_EMPRESAS, COLECAO_DE_LOJAS } from '@plataforma/modulo.dados';
import { chaveDaColecao } from '@plataforma/registros/colecoes';
import { criarContextoV2EmMemoria, DA_EMPRESA, EMPRESA_V2 } from '../../../../tests/suporte/contextoV2';
import { criarLoja, encerrarLoja, type DependenciasDasLojas } from './lojas';

const EMPRESAS = chaveDaColecao(COLECAO_DE_EMPRESAS);
const LOJAS = chaveDaColecao(COLECAO_DE_LOJAS);

function preparar(opcoes: { limite?: number | null; situacaoLojas?: Record<string, string> } = {}) {
  const { banco, ctx } = criarContextoV2EmMemoria([COLECAO_DE_EMPRESAS, COLECAO_DE_LOJAS], {
    plano: { lojas: opcoes.limite ?? null },
  });
  const situacaoLojas = opcoes.situacaoLojas ?? { principal: 'ativa' };
  banco.semear(DA_EMPRESA, { nome: 'Empresa', situacaoLojas, versao: 1 });
  for (const id of Object.keys(situacaoLojas))
    banco.semear(`${DA_EMPRESA}/Lojas/${id}`, { nome: `Loja ${id}`, situacao: situacaoLojas[id], versao: 1 });
  banco.semear(`${DA_EMPRESA}/Uso/atual`, { lojas: Object.keys(situacaoLojas).length });
  const inicializadas: string[] = [];
  const entidades = (colecao: string, entidade: string) =>
    criarEntidadesV2(colecao, ctx, { entidade, versionada: false, lojaId: null });
  const deps: DependenciasDasLojas = {
    ...ctx,
    empresaId: EMPRESA_V2,
    empresas: entidades(EMPRESAS, 'Empresa'),
    lojas: entidades(LOJAS, 'Loja'),
    lerEmpresa: () => {
      const documento = banco.ler(DA_EMPRESA);
      if (!documento) return Promise.resolve(sucesso(null));
      const empresa = { situacaoLojas: documento['situacaoLojas'] as Record<string, string> };
      return Promise.resolve(sucesso({ documento, empresa } as never));
    },
    lerLoja: (id) => {
      const documento = banco.ler(`${DA_EMPRESA}/Lojas/${id}`);
      const loja = {
        id,
        nome: String(documento?.['nome']),
        situacao: 'ativa',
        fusoHorario: 'America/Sao_Paulo',
        versao: 1,
      };
      return Promise.resolve(sucesso(documento ? { documento, loja } : null));
    },
    inicializarLoja: (id) => {
      inicializadas.push(id);
      return Promise.resolve(sucesso(undefined));
    },
  };
  return { banco, deps, inicializadas, uso: () => banco.ler(`${DA_EMPRESA}/Uso/atual`)?.['lojas'] };
}

describe('lojas: casos de uso (F15-T05.h)', () => {
  it('a loja nova entra ativa na empresa, conta no uso e recebe os dados iniciais', async () => {
    const t = preparar();
    expect(await criarLoja(t.deps, { lojaId: 'filial', nome: ' Filial ' })).toEqual(
      sucesso({ id: 'filial', nome: 'Filial', situacao: 'ativa', fusoHorario: 'America/Sao_Paulo', versao: 1 }),
    );
    expect(t.banco.ler(DA_EMPRESA)?.['situacaoLojas']).toEqual({ principal: 'ativa', filial: 'ativa' });
    expect(t.uso()).toBe(2);
    expect(t.inicializadas).toEqual(['filial']);
    const evento = { evento: 'LojaCriada' };
    expect(t.banco.ler(`${DA_EMPRESA}/Auditoria/Loja-filial-1`)).toMatchObject({ ...evento, acao: 'criar' });
    expect(t.banco.ler(`${DA_EMPRESA}/Auditoria/Empresa-${EMPRESA_V2}-2`)).toMatchObject({
      ...evento,
      acao: 'criar_loja',
    });
  });

  it('acima do limite do plano, a loja é recusada, sem gravar nem inicializar (DoD-28)', async () => {
    const t = preparar({ limite: 1 });
    const antes = t.banco.caminhos();
    expect(await criarLoja(t.deps, { nome: 'Filial' })).toEqual(
      falha(erroApp('limite.excedido', { detalhes: { recurso: 'lojas', limite: 1, uso: 1 } })),
    );
    expect(t.banco.caminhos()).toEqual(antes);
    expect(t.uso()).toBe(1);
    expect(t.inicializadas).toEqual([]);
  });

  it('retomar com o id de uma loja que já existe só refaz os dados iniciais, mesmo no limite', async () => {
    const t = preparar({ limite: 1 });
    expect(await criarLoja(t.deps, { lojaId: 'principal', nome: 'Outro nome' })).toMatchObject({
      ok: true,
      valor: { id: 'principal', nome: 'Loja principal' },
    });
    expect(t.uso()).toBe(1);
    expect(t.inicializadas).toEqual(['principal']);
  });

  it('nome vazio, id inválido, leitura que falha e empresa que não existe são recusados com o motivo', async () => {
    const t = preparar();
    const invalido = falha(erroApp('dados.invalidos'));
    expect(await criarLoja(t.deps, { nome: ' ' })).toEqual(invalido);
    expect(await criarLoja(t.deps, { lojaId: 'a/b', nome: 'X' })).toEqual(invalido);
    const semRede = falha(erroApp('rede.indisponivel'));
    const falhando = () => Promise.resolve(semRede);
    expect(await criarLoja({ ...t.deps, lerLoja: falhando }, { lojaId: 'f', nome: 'X' })).toEqual(semRede);
    expect(await criarLoja({ ...t.deps, lerEmpresa: falhando }, { lojaId: 'f', nome: 'X' })).toEqual(semRede);
    expect(await criarLoja({ ...t.deps, inicializarLoja: falhando }, { lojaId: 'g', nome: 'X' })).toEqual(semRede);
    const semEmpresa = { ...t.deps, lerEmpresa: () => Promise.resolve(sucesso(null)) };
    expect(await criarLoja(semEmpresa, { nome: 'X' })).toMatchObject({ erro: { codigo: 'documento.inexistente' } });
  });

  it('encerrar: a loja sai do uso e da situação; a última ativa e a já encerrada são recusadas', async () => {
    const t = preparar({ situacaoLojas: { principal: 'ativa', filial: 'ativa' } });
    expect(await encerrarLoja(t.deps, 'filial')).toEqual(sucesso(undefined));
    expect(t.banco.ler(`${DA_EMPRESA}/Lojas/filial`)?.['situacao']).toBe('encerrada');
    expect(t.banco.ler(DA_EMPRESA)?.['situacaoLojas']).toEqual({ principal: 'ativa', filial: 'encerrada' });
    expect(t.uso()).toBe(1);
    const recusa = falha(erroApp('dados.invalidos', { detalhes: { motivo: 'ultimaLojaAtiva' } }));
    expect(await encerrarLoja(t.deps, 'principal')).toEqual(recusa);
    expect(await encerrarLoja(t.deps, 'filial')).toEqual(recusa);
    expect(t.uso()).toBe(1);
  });

  it('encerrar sem conseguir ler a empresa ou a loja não grava', async () => {
    const t = preparar({ situacaoLojas: { principal: 'ativa', filial: 'ativa' } });
    const semRede = falha(erroApp('rede.indisponivel'));
    const falhando = () => Promise.resolve(semRede);
    expect(await encerrarLoja({ ...t.deps, lerEmpresa: falhando }, 'filial')).toEqual(semRede);
    expect(await encerrarLoja({ ...t.deps, lerLoja: falhando }, 'filial')).toEqual(semRede);
    expect(t.uso()).toBe(2);
  });
});
