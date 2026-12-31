// Repositório v2 do estoque (F6-T02.c): depósitos com `lojaIds` e o contador criado junto, o depósito padrão em
// `Configuracoes/estoque`, os casos de uso v2 (movimentos, auditoria e incrementos), o uso e o limite do plano.
import { describe, expect, it } from 'vitest';

import { ESQUEMAS_DA_PLATAFORMA } from '@plataforma/modulo.esquemas';
import {
  criarContextoV2EmMemoria,
  DA_EMPRESA,
  DA_LOJA,
  errosDosEsquemas,
  primeiraLista,
  valoresDe,
} from '../../../../tests/suporte/contextoV2';
import {
  COLECAO_DE_DEPOSITOS,
  COLECAO_DE_ESTOQUES,
  COLECAO_DE_MOVIMENTOS,
  CONFIGURACAO_DO_ESTOQUE,
  DEPOSITOS,
  DOCUMENTO_DO_ESTOQUE,
  ESTOQUES,
  MOVIMENTOS_DE_ESTOQUE,
} from '../colecoes';
import { ESQUEMAS_DO_ESTOQUE } from '../modulo.esquemas';
import { METADADOS_NEUTROS } from '../../../../tests/suporte/esquemas';
import { depositosEmOrdem } from '../dominio/deposito';
import { criarRepositoriosDoEstoqueV2 } from './repositoriosV2';

type Limites = Readonly<Record<string, number | null>>;

function preparar(plano: Limites = { depositos: null }) {
  const tudo = criarContextoV2EmMemoria(
    [COLECAO_DE_DEPOSITOS, COLECAO_DE_ESTOQUES, COLECAO_DE_MOVIMENTOS, DOCUMENTO_DO_ESTOQUE],
    { plano },
  );
  return { ...tudo, estoque: criarRepositoriosDoEstoqueV2(tudo.ctx) };
}

const ok = <T>(r: { ok: true; valor: T } | { ok: false; erro: { codigo: string } }): T => {
  if (!r.ok) throw new Error(r.erro.codigo);
  return r.valor;
};

/** Cada documento gravado passa no esquema do manifesto do estoque ou da plataforma (os semeados ficam de fora). */
function conferirEsquemas(banco: { caminhos(): string[]; ler(c: string): unknown }) {
  expect(
    errosDosEsquemas(banco, [
      [`${DA_EMPRESA}/Depositos/outra`, null, ''],
      [`${DA_EMPRESA}/Estoques/outra`, null, ''],
      [`${DA_EMPRESA}/Depositos/`, ESQUEMAS_DO_ESTOQUE, DEPOSITOS],
      [`${DA_EMPRESA}/Estoques/`, ESQUEMAS_DO_ESTOQUE, ESTOQUES],
      [`${DA_EMPRESA}/MovimentosEstoque/`, ESQUEMAS_DO_ESTOQUE, MOVIMENTOS_DE_ESTOQUE],
      [`${DA_LOJA}/Configuracoes/estoque`, ESQUEMAS_DO_ESTOQUE, CONFIGURACAO_DO_ESTOQUE],
      [`${DA_EMPRESA}/Auditoria/`, ESQUEMAS_DA_PLATAFORMA, 'empresa/Auditoria'],
      [`${DA_EMPRESA}/Uso/atual`, ESQUEMAS_DA_PLATAFORMA, 'empresa/Uso/atual'],
    ]),
  ).toEqual([]);
}

const auditorias = (banco: { caminhos(): string[] }) =>
  banco
    .caminhos()
    .filter((c) => c.startsWith(`${DA_EMPRESA}/Auditoria/`))
    .map((c) => c.split('/').pop());

describe('estoque v2: depósitos', () => {
  it('cria o depósito na loja, com o contador vazio, o padrão da loja, a auditoria e o uso', async () => {
    const { banco, estoque } = preparar();
    const { id } = ok(await estoque.depositos.criar({ nome: ' Loja ', descricao: 'Fundo', padrao: true }));
    expect(banco.ler(`${DA_EMPRESA}/Depositos/${id}`)).toMatchObject({
      nome: 'Loja',
      descricao: 'Fundo',
      lojaIds: ['loja1'],
      versao: 1,
    });
    expect(banco.ler(`${DA_EMPRESA}/Estoques/${id}`)).toMatchObject({
      porVariante: {},
      porLote: {},
      lojaIds: ['loja1'],
      ultimaOperacao: `Deposito-${id}-1`,
    });
    expect(banco.ler(`${DA_LOJA}/Configuracoes/estoque`)).toMatchObject({ depositoPadraoId: id, versao: 1 });
    expect(banco.ler(`${DA_EMPRESA}/Uso/atual`)).toMatchObject({ depositos: 1, ultimaOperacao: `Deposito-${id}-1` });
    expect(auditorias(banco).sort()).toEqual(['ConfiguracaoEstoque-loja1-1', `Deposito-${id}-1`]);
    conferirEsquemas(banco);
  });

  it('a tela recebe os depósitos da loja, o padrão primeiro e marcado, e a lista completa à parte', async () => {
    const { banco, estoque } = preparar();
    banco.semear(`${DA_EMPRESA}/Depositos/outra`, { nome: 'Outra loja', descricao: '', lojaIds: ['loja2'] });
    const a = ok(await estoque.depositos.criar({ nome: 'Alfa' }));
    const b = ok(await estoque.depositos.criar({ nome: 'Beta', descricao: '' }));
    const c = ok(await estoque.depositos.criar({ nome: 'Gama' }));
    expect(await estoque.casosDeUso.definirDepositoPadrao(b.id, [a.id, b.id])).toEqual({ ok: true, valor: undefined });
    ok(await estoque.depositos.excluir(c.id));
    // F13-T01: o listener entrega as entidades (excluídas inclusive); a lista da tela sai do conversor da `ui`.
    const depositos = await primeiraLista(valoresDe(estoque.depositos.ouvir));
    expect(depositos.map((d) => [d.nome, d.padrao, d.excluido])).toEqual([
      ['Alfa', false, false],
      ['Beta', true, false],
      ['Gama', false, true],
    ]);
    const lista = depositosEmOrdem(depositos);
    expect(lista.map((d) => [d.id, d.nome, d.padrao])).toEqual([
      [b.id, 'Beta', true],
      [a.id, 'Alfa', false],
    ]);
    expect(depositos).toHaveLength(3);

    ok(await estoque.depositos.atualizar(a.id, { nome: 'Alfa 2', padrao: true }));
    expect(banco.ler(`${DA_EMPRESA}/Depositos/${a.id}`)).toMatchObject({ nome: 'Alfa 2', versao: 2 });
    expect(banco.ler(`${DA_LOJA}/Configuracoes/estoque`)).toMatchObject({ depositoPadraoId: a.id, versao: 2 });
    ok(await estoque.depositos.atualizar(a.id, { padrao: false }));
    expect(banco.ler(`${DA_LOJA}/Configuracoes/estoque`)).toMatchObject({ depositoPadraoId: null, versao: 3 });
    expect(await estoque.depositos.atualizar(a.id, { padrao: false })).toEqual({ ok: true, valor: undefined });
    expect(banco.ler(`${DA_LOJA}/Configuracoes/estoque`)).toMatchObject({ versao: 3 });
    expect(await estoque.depositos.atualizar('nao-existe', { nome: 'X' })).toMatchObject({
      ok: false,
      erro: { codigo: 'documento.inexistente' },
    });
    expect(banco.ler(`${DA_EMPRESA}/Uso/atual`)).toMatchObject({ depositos: 2 });
    conferirEsquemas(banco);
  });

  it('E-27 (F14-T06): o estoqueMinimo da schemaVersao 3 chega à entidade, e editar o depósito o mantém', async () => {
    const { banco, estoque } = preparar();
    const minimo = { p1: 5, p2: 0 };
    banco.semear(`${DA_EMPRESA}/Depositos/feira`, {
      ...METADADOS_NEUTROS,
      schemaVersao: 3,
      nome: 'Feira',
      descricao: '',
      lojaIds: ['loja1'],
      estoqueMinimo: { ...minimo, p3: -1 },
    });
    const [feira] = await primeiraLista(valoresDe(estoque.depositos.ouvir));
    expect(feira).toMatchObject({ id: 'feira', estoqueMinimo: minimo });
    // O app desta versão grava a 2 e não conhece o mínimo, mas a edição parcial não o apaga (expand, D-64).
    ok(await estoque.depositos.atualizar('feira', { nome: 'Feira de março' }));
    expect(banco.ler(`${DA_EMPRESA}/Depositos/feira`)).toMatchObject({
      nome: 'Feira de março',
      schemaVersao: 3,
      estoqueMinimo: { ...minimo, p3: -1 },
    });
    const criado = ok(await estoque.depositos.criar({ nome: 'Novo' }));
    expect(banco.ler(`${DA_EMPRESA}/Depositos/${criado.id}`)).toMatchObject({ schemaVersao: 2 });
    expect(banco.ler(`${DA_EMPRESA}/Depositos/${criado.id}`)).not.toHaveProperty('estoqueMinimo');
  });

  it('o limite do plano nega o cadastro e a restauração acima dele (DoD-28); excluir devolve o uso', async () => {
    const { banco, estoque } = preparar({ depositos: 1 });
    const a = ok(await estoque.depositos.criar({ nome: 'Alfa' }));
    const antes = banco.caminhos();
    expect(await estoque.depositos.criar({ nome: 'Beta' })).toMatchObject({
      ok: false,
      erro: { codigo: 'limite.excedido', detalhes: { recurso: 'depositos', limite: 1, uso: 1 } },
    });
    expect(banco.caminhos()).toEqual(antes);

    ok(await estoque.depositos.excluir(a.id));
    ok(await estoque.depositos.excluir(a.id));
    expect(banco.ler(`${DA_EMPRESA}/Uso/atual`)).toMatchObject({ depositos: 0 });
    const b = ok(await estoque.depositos.criar({ nome: 'Beta' }));
    expect(await estoque.depositos.restaurar(a.id)).toMatchObject({ ok: false, erro: { codigo: 'limite.excedido' } });
    ok(await estoque.depositos.excluir(b.id));
    ok(await estoque.depositos.restaurar(a.id));
    ok(await estoque.depositos.restaurar(a.id));
    expect(banco.ler(`${DA_EMPRESA}/Depositos/${a.id}`)).toMatchObject({ excluido: false, versao: 3 });
    expect(banco.ler(`${DA_EMPRESA}/Uso/atual`)).toMatchObject({ depositos: 1, ultimaOperacao: `Deposito-${a.id}-3` });
    expect(await estoque.depositos.restaurar('nao-existe')).toMatchObject({
      ok: false,
      erro: { codigo: 'documento.inexistente' },
    });
    conferirEsquemas(banco);
  });

  it('excluir depósito com saldo em estoque zera porVariante e registra auditoria de reposição (decisão 2a)', async () => {
    const { banco, estoque } = preparar({ depositos: 2 });
    const d1 = ok(await estoque.depositos.criar({ nome: 'Principal', descricao: '', padrao: true })).id;
    const d2 = ok(await estoque.depositos.criar({ nome: 'Filial' })).id;
    ok(await estoque.casosDeUso.definir({ produtoId: 'p1', novo: 7, depositoId: d2, estoqueNaTela: 0 }));
    ok(await estoque.casosDeUso.definir({ produtoId: 'p2', novo: 3, depositoId: d1, estoqueNaTela: 0 }));
    expect(banco.ler(`${DA_EMPRESA}/Estoques/${d2}`)?.['porVariante']).toEqual({ p1: 7 });

    ok(await estoque.depositos.excluir(d2));

    expect(banco.ler(`${DA_EMPRESA}/Estoques/${d2}`)?.['porVariante']).toEqual({ p1: 0 });
    expect(banco.ler(`${DA_EMPRESA}/Estoques/${d1}`)?.['porVariante']).toEqual({ p2: 3 });
    expect(banco.ler(`${DA_EMPRESA}/Depositos/${d2}`)).toMatchObject({ excluido: true });
    expect(banco.ler(`${DA_EMPRESA}/Uso/atual`)).toMatchObject({ depositos: 1 });
    const zeramentos = auditorias(banco).filter((a) => a?.startsWith('Reposicao-'));
    expect(zeramentos).toHaveLength(1);
    expect(banco.ler(`${DA_EMPRESA}/Auditoria/${zeramentos[0]}`)).toMatchObject({
      entidade: 'Reposicao',
      acao: 'ajustar',
      estoqueDelta: [{ varianteId: 'p1', depositoId: d2, loteId: null, delta: -7 }],
    });
    conferirEsquemas(banco);
  });
});

describe('estoque v2: movimentos', () => {
  it('ajustar, definir (em transação) e repor gravam movimentos, auditoria com estoqueDelta e incrementos', async () => {
    const { banco, estoque } = preparar();
    const d1 = ok(await estoque.depositos.criar({ nome: 'Loja', descricao: '', padrao: true })).id;
    const d2 = ok(await estoque.depositos.criar({ nome: 'Fundo' })).id;
    const saldo = () => banco.ler(`${DA_EMPRESA}/Estoques/${d1}`)?.['porVariante'];

    ok(
      await estoque.casosDeUso.ajustar({
        produtoId: 'p1',
        delta: 3,
        depositoId: d1,
        estoqueNaTela: 0,
        temEntrada: false,
      }),
    );
    expect(saldo()).toEqual({ p1: 3 });
    const ajuste = auditorias(banco).find((a) => a?.startsWith('Movimento-'));
    const movimentoId = ajuste?.split('-').slice(1, -1).join('-') ?? '';
    expect(banco.ler(`${DA_EMPRESA}/MovimentosEstoque/${movimentoId}`)).toMatchObject({
      produtoId: 'p1',
      varianteId: 'p1',
      depositoId: d1,
      lojaId: 'loja1',
      delta: 3,
      tipo: 'AJUSTE',
      refId: null,
    });
    expect(banco.ler(`${DA_EMPRESA}/Auditoria/${ajuste}`)).toMatchObject({
      entidade: 'Movimento',
      acao: 'ajustar',
      evento: 'EstoqueAjustado',
      estoqueDelta: [{ varianteId: 'p1', depositoId: d1, loteId: null, delta: 3 }],
    });
    expect(banco.ler(`${DA_EMPRESA}/Estoques/${d1}`)).toMatchObject({ ultimaOperacao: ajuste });

    ok(await estoque.casosDeUso.definir({ produtoId: 'p1', novo: 10, depositoId: d1, estoqueNaTela: 99 }));
    expect(saldo()).toEqual({ p1: 10 });
    const quantos = banco.caminhos().length;
    ok(await estoque.casosDeUso.definir({ produtoId: 'p1', novo: 10, depositoId: d1, estoqueNaTela: 0 }));
    ok(
      await estoque.casosDeUso.ajustar({
        produtoId: 'p1',
        delta: 0,
        depositoId: d1,
        estoqueNaTela: 0,
        temEntrada: true,
      }),
    );
    expect(banco.caminhos()).toHaveLength(quantos);

    ok(
      await estoque.casosDeUso.repor(
        [
          { produtoId: 'p1', quantidade: '5' },
          { produtoId: 'p2', quantidade: 2 },
          { produtoId: 'p3', quantidade: 0 },
          { produtoId: '', quantidade: 4 },
          { produtoId: 'p4', quantidade: 'x' },
        ],
        null,
      ),
    );
    expect(saldo()).toEqual({ p1: 15, p2: 2 });
    const reposicao = auditorias(banco).find((a) => a?.startsWith('Reposicao-'));
    expect(banco.ler(`${DA_EMPRESA}/Auditoria/${reposicao}`)).toMatchObject({ entidade: 'Reposicao', acao: 'repor' });
    const daReposicao = banco
      .caminhos()
      .filter((c) => c.startsWith(`${DA_EMPRESA}/MovimentosEstoque/`))
      .map((c) => banco.ler(c))
      .filter((m) => m?.['tipo'] === 'REPOSICAO');
    expect(daReposicao.map((m) => [m?.['produtoId'], m?.['delta'], m?.['refId']])).toEqual([
      ['p1', 5, reposicao?.split('-').slice(1, -1).join('-')],
      ['p2', 2, reposicao?.split('-').slice(1, -1).join('-')],
    ]);
    ok(
      await estoque.casosDeUso.ajustar({
        produtoId: 'p1',
        delta: -20,
        depositoId: d2,
        estoqueNaTela: 0,
        temEntrada: null,
      }),
    );
    expect(banco.ler(`${DA_EMPRESA}/Estoques/${d2}`)?.['porVariante']).toEqual({ p1: -20 });
    expect(await estoque.casosDeUso.repor([], d1)).toEqual({ ok: true, valor: undefined });
    conferirEsquemas(banco);
  });

  it('sem depósito escolhido e sem padrão na loja: estoque.semDeposito, sem gravar', async () => {
    const { banco, estoque } = preparar();
    const ajuste = { produtoId: 'p1', delta: 1, depositoId: null, estoqueNaTela: 0, temEntrada: null };
    expect(await estoque.casosDeUso.ajustar(ajuste)).toMatchObject({
      ok: false,
      erro: { codigo: 'estoque.semDeposito' },
    });
    expect(
      await estoque.casosDeUso.definir({ produtoId: 'p1', novo: 1, depositoId: null, estoqueNaTela: null }),
    ).toMatchObject({ ok: false, erro: { codigo: 'estoque.semDeposito' } });
    expect(await estoque.casosDeUso.repor([{ produtoId: 'p1', quantidade: 1 }], null)).toMatchObject({ ok: false });
    expect(await estoque.paraOCatalogo.prepararAcerto()).toMatchObject({ ok: false });
    expect(await estoque.casosDeUso.ajustar({ ...ajuste, delta: 0.5 })).toMatchObject({
      ok: false,
      erro: { codigo: 'estoque.quantidadeInvalida' },
    });
    expect(
      await estoque.casosDeUso.definir({ produtoId: 'p1', novo: 1.5, depositoId: 'd1', estoqueNaTela: null }),
    ).toMatchObject({ ok: false, erro: { codigo: 'estoque.quantidadeInvalida' } });
    expect(banco.caminhos()).toEqual([`${DA_EMPRESA}/Uso/atual`]);
  });

  it('para o catálogo: os saldos dos depósitos da loja e o acerto do formulário no depósito padrão', async () => {
    const { banco, ctx, estoque } = preparar();
    const d1 = ok(await estoque.depositos.criar({ nome: 'Loja', descricao: '', padrao: true })).id;
    banco.semear(`${DA_EMPRESA}/Estoques/outra`, { porVariante: { p1: 50 }, porLote: {}, lojaIds: ['loja2'] });
    const acerto = ok(await estoque.paraOCatalogo.prepararAcerto());
    const lote = ctx.unidadeDeTrabalho.lote();
    acerto(lote, { produtoId: 'p1', varianteId: 'p1', delta: 4, motivo: 'Formulário do produto' });
    acerto(lote, { produtoId: 'p2', varianteId: 'p2', delta: 0, motivo: '' });
    const envio = lote.enviar();
    if (!envio.ok) throw new Error(envio.erro.codigo);
    ok(await envio.valor.noServidor);
    const saldos = await primeiraLista(valoresDe(estoque.saldos.ouvir));
    expect(saldos).toEqual({ [d1]: { p1: 4 } });
    expect(await estoque.paraAVenda.depositoPadrao()).toBe(d1);
    const movimentos = banco.caminhos().filter((c) => c.startsWith(`${DA_EMPRESA}/MovimentosEstoque/`));
    expect(movimentos.map((c) => banco.ler(c))).toMatchObject([
      { tipo: 'DEFINICAO', delta: 4, motivo: 'Formulário do produto' },
    ]);
  });

  it('F7-T07: transferir, listarMovimentos e excluir depósito padrão transferindo saldo + padrão', async () => {
    const { banco, estoque } = preparar({ depositos: 2 });
    const d1 = ok(await estoque.depositos.criar({ nome: 'Principal', descricao: '', padrao: true })).id;
    const d2 = ok(await estoque.depositos.criar({ nome: 'Filial' })).id;
    ok(await estoque.casosDeUso.definir({ produtoId: 'p1', novo: 10, depositoId: d1, estoqueNaTela: 0 }));
    ok(
      await estoque.casosDeUso.transferir({
        origemId: d1,
        destinoId: d2,
        itens: [{ produtoId: 'p1', quantidade: 3 }],
        motivo: 'Repor filial',
      }),
    );
    expect(banco.ler(`${DA_EMPRESA}/Estoques/${d1}`)?.['porVariante']).toEqual({ p1: 7 });
    expect(banco.ler(`${DA_EMPRESA}/Estoques/${d2}`)?.['porVariante']).toEqual({ p1: 3 });

    const lista = await estoque.casosDeUso.listarMovimentos('p1', [d1, d2], 10);
    expect(lista.map((m) => [m.tipo, m.depositoId, m.delta])).toEqual(
      expect.arrayContaining([
        ['DEFINICAO', d1, 10],
        ['TRANSFERENCIA_SAIDA', d1, -3],
        ['TRANSFERENCIA_ENTRADA', d2, 3],
      ]),
    );
    // Só os depósitos pedidos, que são os da loja (F15-T05.e, AF-71).
    const doD2 = await estoque.casosDeUso.listarMovimentos('p1', [d2], 10);
    expect(doD2.map((m) => m.depositoId)).toEqual([d2]);
    expect(await estoque.casosDeUso.listarMovimentos('p1', [], 10)).toEqual([]);

    ok(await estoque.depositos.excluir(d1, { transferirParaId: d2 }));
    expect(banco.ler(`${DA_EMPRESA}/Estoques/${d1}`)?.['porVariante']).toEqual({ p1: 0 });
    expect(banco.ler(`${DA_EMPRESA}/Estoques/${d2}`)?.['porVariante']).toEqual({ p1: 10 });
    expect(banco.ler(`${DA_LOJA}/Configuracoes/estoque`)).toMatchObject({ depositoPadraoId: d2, versao: 2 });
    conferirEsquemas(banco);
  });

  it('com mais de 30 depósitos, o limite do filtro `in`, junta as consultas pela data (F15-T05.e)', async () => {
    const { banco, estoque } = preparar();
    const depositos = Array.from({ length: 65 }, (_, i) => `dep${i}`);
    // Do mais antigo para o mais novo: m0 (1ª consulta), m1 (3ª), m2 (2ª), m3 (1ª).
    for (const [i, d] of [0, 64, 40, 1].entries()) {
      const em = new Date(Date.UTC(2026, 11, 1 + i));
      banco.semear(`${DA_EMPRESA}/MovimentosEstoque/m${i}`, { produtoId: 'p1', depositoId: `dep${d}`, em });
    }
    const ids = async (limite: number) =>
      (await estoque.casosDeUso.listarMovimentos('p1', depositos, limite)).map((m) => m.id);
    expect(await ids(10)).toEqual(['m3', 'm2', 'm1', 'm0']);
    expect(await ids(3)).toEqual(['m3', 'm2', 'm1']);
  });
});
