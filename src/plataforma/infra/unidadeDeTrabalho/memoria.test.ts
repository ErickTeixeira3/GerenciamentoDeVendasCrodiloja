import { describe, expect, it } from 'vitest';

import { sucesso, falha, erroApp, type Result } from '../../dominio/erros';
import {
  horaDoServidor,
  incremento,
  LIMITE_DO_LOTE,
  referenciaA,
  unirAoArray,
  type EnvioDoLote,
} from '../../aplicacao/unidadeDeTrabalho';
import { criarRegistroDeColecoes, declararColecao } from '../../registros/colecoes';
import { criarCaminhos } from '../../tenancy/caminhos';
import { criarRelogioManual } from '../adaptadores';
import { criarBancoEmMemoria, criarUnidadeDeTrabalhoEmMemoria, iguais } from './memoria';

const CONTEXTO = { empresaId: 'crodiloja', lojaId: 'principal' };
const colecoes = criarRegistroDeColecoes([
  declararColecao('empresa', 'Produtos', { dono: 'catalogo' }),
  declararColecao('loja', 'Vendas', { dono: 'vendas' }),
  declararColecao('loja', 'Configuracoes', { dono: 'pagamentos', documento: 'formasPagamento' }),
]);
const caminhos = criarCaminhos({ tipo: 'raiz', contextoDaRaiz: CONTEXTO }, CONTEXTO, colecoes);
const AGORA = new Date('2026-12-10T12:00:00Z');
const PRODUTO = { colecao: 'empresa/Produtos', id: 'p1' };
const VENDA = { colecao: 'loja/Vendas', id: 'v1' };

/** A confirmação do servidor de um lote aplicado no aparelho. */
function noServidor(envio: Result<EnvioDoLote>): Promise<Result<void>> {
  if (!envio.ok) throw new Error(envio.erro.codigo);
  return envio.valor.noServidor;
}

function preparar() {
  const banco = criarBancoEmMemoria(criarRelogioManual(AGORA));
  banco.semear('Produtos/p1', { nome: 'Brinco', estoque: 5, estoquePorDeposito: { d1: 2 }, historicoLogs: [{ a: 1 }] });
  return { banco, uow: criarUnidadeDeTrabalhoEmMemoria(banco, caminhos) };
}

describe('Unidade de Trabalho em memória: lote', () => {
  it('aplica criação, atualização com campo de mapa, incremento, união e hora do servidor', async () => {
    const { banco, uow } = preparar();
    const lote = uow.lote();
    lote.criar(VENDA, { total: 10, criadoEm: horaDoServidor(), itens: [{ q: 1 }] });
    lote.incrementar(
      PRODUTO,
      { estoque: -1, 'estoquePorDeposito.d1': -1, 'estoquePorDeposito.d2': -1 },
      {
        atualizadoEm: horaDoServidor(),
        historicoLogs: unirAoArray({ a: 1 }, { a: 2 }),
      },
    );
    expect(lote.operacoes).toBe(2);
    expect(await noServidor(lote.enviar())).toEqual(sucesso(undefined));
    expect(banco.ler('Vendas/v1')).toEqual({ total: 10, criadoEm: AGORA, itens: [{ q: 1 }] });
    expect(banco.ler('Produtos/p1')).toEqual({
      nome: 'Brinco',
      estoque: 4,
      estoquePorDeposito: { d1: 1, d2: -1 },
      historicoLogs: [{ a: 1 }, { a: 2 }],
      atualizadoEm: AGORA,
    });
  });

  it('é atômico: uma operação que falha não grava nenhuma', () => {
    const { banco, uow } = preparar();
    const lote = uow.lote();
    lote.atualizarParcial(PRODUTO, { estoque: 0 });
    lote.atualizarParcial({ colecao: 'empresa/Produtos', id: 'nao-existe' }, { estoque: 0 });
    const envio = lote.enviar();
    expect(envio).toEqual(falha(erroApp('documento.inexistente', { detalhes: { caminho: 'Produtos/nao-existe' } })));
    expect(banco.ler('Produtos/p1')?.['estoque']).toBe(5);
  });

  it('criar recusa documento que já existe; mesclar cria ou mescla mapas', () => {
    const { banco, uow } = preparar();
    const recusado = uow.lote();
    recusado.criar(PRODUTO, { nome: 'Outro' });
    expect(recusado.enviar()).toMatchObject({ ok: false, erro: { codigo: 'documento.existente' } });

    const lote = uow.lote();
    lote.mesclar({ colecao: 'loja/Configuracoes/formasPagamento' }, { pix: { taxa: 1 }, n: incremento(2) });
    lote.mesclar(PRODUTO, { estoquePorDeposito: { d3: 7 }, venda: referenciaA(VENDA) });
    expect(lote.enviar().ok).toBe(true);
    expect(banco.ler('Configuracoes/formasPagamento')).toEqual({ pix: { taxa: 1 }, n: 2 });
    expect(banco.ler('Produtos/p1')).toMatchObject({
      estoquePorDeposito: { d1: 2, d3: 7 },
      venda: { id: 'v1', caminho: 'Vendas/v1' },
    });
  });

  it('recusa lote acima do limite sem gravar; lote vazio é sucesso', () => {
    const { banco, uow } = preparar();
    const grande = uow.lote();
    for (let i = 0; i <= LIMITE_DO_LOTE; i++) grande.mesclar({ colecao: 'loja/Vendas', id: `v${i}` }, { i });
    expect(grande.enviar()).toMatchObject({ ok: false, erro: { codigo: 'lote.grandeDemais' } });
    expect(banco.caminhos()).toEqual(['Produtos/p1']);
    expect(uow.lote().enviar().ok).toBe(true);
  });

  it('não aceita escrita depois do envio', () => {
    const { uow } = preparar();
    const lote = uow.lote();
    lote.enviar();
    expect(() => lote.mesclar(VENDA, {})).toThrow('depois do envio');
  });

  it('sem rede: aplica na hora e confirma no servidor quando a conexão volta', async () => {
    const { banco, uow } = preparar();
    banco.definirConexao(false);
    const lote = uow.lote();
    lote.criar(VENDA, { total: 1 });
    const confirmacao = noServidor(lote.enviar());
    expect(banco.ler('Vendas/v1')).toEqual({ total: 1 });
    expect(banco.enviosPendentes).toBe(1);
    let confirmado = false;
    void confirmacao.then(() => (confirmado = true));
    await Promise.resolve();
    expect(confirmado).toBe(false);
    banco.definirConexao(true);
    expect(await confirmacao).toEqual(sucesso(undefined));
    expect(confirmado).toBe(true);
    expect(banco.enviosPendentes).toBe(0);
  });
});

describe('Unidade de Trabalho em memória: transação', () => {
  it('lê, confere a versão e grava só no fim, com sucesso', async () => {
    const { banco, uow } = preparar();
    banco.semear('Vendas/v1', { status: 'ativa', versao: 2 });
    const r = await uow.emTransacao(async (t) => {
      const venda = await t.exigirVersao(VENDA, 2);
      if (!venda.ok) return venda;
      t.atualizarParcial(VENDA, { status: 'cancelada', versao: incremento(1) });
      expect(banco.ler('Vendas/v1')?.['status']).toBe('ativa');
      expect(await t.ler({ colecao: 'loja/Vendas', id: 'v9' })).toBeNull();
      return sucesso('ok');
    });
    expect(r).toEqual(sucesso('ok'));
    expect(banco.ler('Vendas/v1')).toEqual({ status: 'cancelada', versao: 3 });
  });

  it('não grava nada quando o caso de uso devolve falha ou a versão não confere', async () => {
    const { banco, uow } = preparar();
    banco.semear('Vendas/v1', { status: 'ativa' });
    const conflito = await uow.emTransacao(async (t) => {
      t.atualizarParcial(VENDA, { status: 'x' });
      return t.exigirVersao(VENDA, 1);
    });
    expect(conflito).toMatchObject({ ok: false, erro: { codigo: 'concorrencia.conflito' } });
    const recusa = await uow.emTransacao(async (t) => {
      t.atualizarParcial(VENDA, { status: 'y' });
      return Promise.resolve(falha(erroApp('vendas.jaCancelada')));
    });
    expect(recusa).toEqual(falha(erroApp('vendas.jaCancelada')));
    expect(banco.ler('Vendas/v1')).toEqual({ status: 'ativa' });
  });

  it('falha de gravação no fim vira falha; sem rede, falha logo', async () => {
    const { banco, uow } = preparar();
    const r = await uow.emTransacao(async (t) => {
      t.atualizarParcial(VENDA, { status: 'x' });
      return Promise.resolve(sucesso(1));
    });
    expect(r).toMatchObject({ ok: false, erro: { codigo: 'documento.inexistente' } });
    banco.definirConexao(false);
    expect(await uow.emTransacao(async () => Promise.resolve(sucesso(1)))).toEqual(falha(erroApp('rede.indisponivel')));
  });
});

describe('comparação e cópia', () => {
  it('compara mapas sem depender da ordem das chaves, listas e datas', () => {
    expect(iguais({ a: 1, b: [1, { c: 2 }] }, { b: [1, { c: 2 }], a: 1 })).toBe(true);
    expect(iguais({ a: 1 }, { a: 1, b: 2 })).toBe(false);
    expect(iguais({ a: 1, b: undefined }, { a: 1, c: 2 })).toBe(false);
    expect(iguais([1], [1, 2])).toBe(false);
    expect(iguais(new Date(1), new Date(1))).toBe(true);
    expect(iguais(new Date(1), new Date(2))).toBe(false);
  });

  it('avisa os observadores a cada gravação, até o cancelamento', () => {
    const { banco, uow } = preparar();
    let avisos = 0;
    const parar = banco.observar(() => avisos++);
    banco.semear('Vendas/v2', {});
    const lote = uow.lote();
    lote.atualizarParcial(PRODUTO, { estoque: 1 });
    lote.enviar();
    parar();
    banco.semear('Vendas/v3', {});
    expect(avisos).toBe(2);
  });

  it('a leitura devolve cópia: mudar o resultado não muda o banco', () => {
    const { banco } = preparar();
    banco.semear('Vendas/v1', { em: new Date(5), itens: [{ q: 1 }] });
    const lida = banco.ler('Vendas/v1') as { em: Date; itens: { q: number }[] };
    lida.em.setTime(9);
    (lida.itens[0] as { q: number }).q = 7;
    expect(banco.ler('Vendas/v1')).toEqual({ em: new Date(5), itens: [{ q: 1 }] });
  });
});
