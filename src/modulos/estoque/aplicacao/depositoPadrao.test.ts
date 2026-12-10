import { describe, expect, it } from 'vitest';

import { AGORA_DOS_TESTES, criarContextoEmMemoria } from '@plataforma/infra/contextoEmMemoria';
import { criarRepositorioBaseV1 } from '@plataforma/infra/repositorioBaseV1';
import { COLECAO_DE_DEPOSITOS, DEPOSITOS } from '../colecoes';
import { definirDepositoPadraoV1, type DependenciasDoDepositoPadrao } from './depositoPadrao';

function preparar() {
  const tudo = criarContextoEmMemoria([COLECAO_DE_DEPOSITOS]);
  const deps: DependenciasDoDepositoPadrao = {
    unidadeDeTrabalho: tudo.ctx.unidadeDeTrabalho,
    depositos: criarRepositorioBaseV1(DEPOSITOS, tudo.ctx),
  };
  tudo.banco.semear('Depositos/d1', { nome: 'Loja', padrao: true, historicoLogs: [{ acao: 'CRIACAO' }] });
  tudo.banco.semear('Depositos/d2', { nome: 'Feira', padrao: false });
  tudo.banco.semear('Depositos/d3', { nome: 'Casa' });
  return { ...tudo, deps };
}

describe('definirDepositoPadraoV1 (TAXDEP-07)', () => {
  it('um lote só: o escolhido vira padrão, os outros deixam de ser, cada um com o histórico de hoje', async () => {
    const { banco, deps } = preparar();
    expect(await definirDepositoPadraoV1(deps, 'd2', ['d1', 'd2', 'd3', 'd2'])).toEqual({ ok: true, valor: undefined });
    expect(banco.ler('Depositos/d1')).toMatchObject({
      padrao: false,
      atualizadoEm: AGORA_DOS_TESTES,
      atualizadoPor: 'u1@teste.local',
      historicoLogs: [
        { acao: 'CRIACAO' },
        { acao: 'EDICAO', detalhes: 'Depósito atualizado', alteracoes: { padrao: false }, uid: 'u1' },
      ],
    });
    expect(banco.ler('Depositos/d2')).toMatchObject({ padrao: true });
    expect(banco.ler('Depositos/d2')?.['historicoLogs']).toHaveLength(1);
    expect(banco.ler('Depositos/d3')).toMatchObject({ padrao: false });
  });

  it('um depósito da lista não existe mais: nada é gravado (antes, os outros ficavam gravados)', async () => {
    const { banco, deps } = preparar();
    const r = await definirDepositoPadraoV1(deps, 'd2', ['d1', 'sumiu', 'd2']);
    expect(r.ok ? null : r.erro.codigo).toBe('documento.inexistente');
    expect(banco.ler('Depositos/d1')).toMatchObject({ padrao: true });
    expect(banco.ler('Depositos/d2')).toMatchObject({ padrao: false });
  });

  it('sem rede: grava no aparelho e só confirma quando a conexão volta', async () => {
    const { banco, deps } = preparar();
    banco.definirConexao(false);
    let confirmado = false;
    const r = definirDepositoPadraoV1(deps, 'd3', ['d1', 'd2', 'd3']);
    void r.then(() => (confirmado = true));
    await new Promise((resolver) => setTimeout(resolver, 0));
    expect(banco.ler('Depositos/d3')).toMatchObject({ padrao: true });
    expect(confirmado).toBe(false);
    banco.definirConexao(true);
    expect(await r).toEqual({ ok: true, valor: undefined });
  });
});
