// Exclusão de depósito retomável no repositório v2 (F11-T07.a; AF-08, D-95, D-96): o último lote leva a última
// operação de estoque, a exclusão, o padrão novo, o uso (−1) e o que os participantes desligam do depósito; o padrão
// vai para outro depósito ativo da loja, e o último depósito ativo não sai.
import { describe, expect, it } from 'vitest';

import type { Alvo, UnidadeDeTrabalho } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { erroApp, falha } from '@plataforma/dominio/erros';
import { criarContextoV2EmMemoria, DA_EMPRESA, DA_LOJA } from '../../../../tests/suporte/contextoV2';
import { criarParticipantesDaExclusaoDoDeposito, ULTIMO_DEPOSITO } from '../aplicacao/exclusaoDoDeposito';
import { COLECAO_DE_DEPOSITOS, COLECAO_DE_ESTOQUES, COLECAO_DE_MOVIMENTOS, DOCUMENTO_DO_ESTOQUE } from '../colecoes';
import { criarRepositoriosDoEstoqueV2 } from './repositoriosV2';

const ok = <T>(r: { ok: true; valor: T } | { ok: false; erro: { codigo: string } }): T => {
  if (!r.ok) throw new Error(r.erro.codigo);
  return r.valor;
};

/** O repositório com um participante que grava um marcador no último lote, e os lotes enviados contados. */
function preparar() {
  const tudo = criarContextoV2EmMemoria(
    [COLECAO_DE_DEPOSITOS, COLECAO_DE_ESTOQUES, COLECAO_DE_MOVIMENTOS, DOCUMENTO_DO_ESTOQUE],
    { plano: { depositos: null } },
  );
  const controle = { enviados: 0, falharNo: 0 };
  const uow = tudo.ctx.unidadeDeTrabalho;
  const unidadeDeTrabalho: UnidadeDeTrabalho = {
    lote: () =>
      new Proxy(uow.lote(), {
        get(lote, p, r) {
          if (p !== 'enviar') return Reflect.get(lote, p, r);
          return () => {
            controle.enviados += 1;
            return controle.enviados === controle.falharNo ? falha(erroApp('rede.indisponivel')) : lote.enviar();
          };
        },
      }),
    emTransacao: (executar) => uow.emTransacao(executar),
  };
  const preparados: string[] = [];
  const participantes = criarParticipantesDaExclusaoDoDeposito().registrar('teste', {
    async preparar(depositoId) {
      preparados.push(depositoId);
      return (escritas) => escritas.criar({ colecao: 'empresa/Uso', id: `marcador-${depositoId}` }, { depositoId });
    },
  });
  const estoque = criarRepositoriosDoEstoqueV2(
    { ...tudo.ctx, unidadeDeTrabalho },
    { participantesDaExclusao: participantes },
  );
  /** Cria um depósito com `n` variantes de saldo 2 (`p1`…`pn`). */
  const criarComSaldo = async (nome: string, n: number, padrao = false) => {
    const id = ok(await estoque.depositos.criar({ nome, descricao: '', padrao })).id;
    const itens = Array.from({ length: n }, (_, i) => ({ produtoId: `p${i + 1}`, quantidade: 2 }));
    if (n > 0) ok(await estoque.casosDeUso.repor(itens, id));
    return id;
  };
  return { ...tudo, estoque, controle, preparados, criarComSaldo };
}

const saldos = (banco: { ler(c: string): Record<string, unknown> | null }, id: string) =>
  Object.values((banco.ler(`${DA_EMPRESA}/Estoques/${id}`)?.['porVariante'] ?? {}) as Record<string, number>);

describe('estoque v2: exclusão de depósito retomável (F11-T07.a)', () => {
  it('até 15 variantes, tudo num lote só: zeramento, exclusão, padrão novo (D-96), uso e participantes', async () => {
    const { banco, estoque, controle, preparados, criarComSaldo } = preparar();
    banco.semear(`${DA_EMPRESA}/Depositos/outra`, { nome: 'Aaa outra loja', descricao: '', lojaIds: ['loja2'] });
    const d1 = await criarComSaldo('Principal', 15, true);
    await criarComSaldo('Zeta', 0);
    const beta = await criarComSaldo('beta', 0);
    const alfa = await criarComSaldo('Alfa', 0);
    ok(await estoque.depositos.excluir(alfa));
    const antes = controle.enviados;

    ok(await estoque.depositos.excluir(d1));

    expect(controle.enviados - antes).toBe(1);
    expect(preparados).toEqual([alfa, d1]);
    expect(saldos(banco, d1)).toEqual(Array(15).fill(0));
    expect(banco.ler(`${DA_EMPRESA}/Depositos/${d1}`)).toMatchObject({ excluido: true });
    expect(banco.ler(`${DA_LOJA}/Configuracoes/estoque`)).toMatchObject({ depositoPadraoId: beta });
    expect(banco.ler(`${DA_EMPRESA}/Uso/atual`)).toMatchObject({ depositos: 2 });
    expect(banco.ler(`${DA_EMPRESA}/Uso/marcador-${d1}`)).toMatchObject({ depositoId: d1 });
  });

  it('acima do teto: o estoque sai antes, e uma falha no meio deixa o depósito ativo até repetir', async () => {
    const { banco, estoque, controle, criarComSaldo } = preparar();
    const d1 = await criarComSaldo('Principal', 20, true);
    const d2 = await criarComSaldo('Filial', 0);
    controle.falharNo = controle.enviados + 2;

    expect(await estoque.depositos.excluir(d1, { transferirParaId: d2 })).toMatchObject({
      ok: false,
      erro: { codigo: 'rede.indisponivel' },
    });
    expect(saldos(banco, d2)).toEqual(Array(7).fill(2));
    expect(banco.ler(`${DA_EMPRESA}/Depositos/${d1}`)).toMatchObject({ excluido: false });
    expect(banco.ler(`${DA_LOJA}/Configuracoes/estoque`)).toMatchObject({ depositoPadraoId: d1 });
    expect(banco.ler(`${DA_EMPRESA}/Uso/atual`)).toMatchObject({ depositos: 2 });
    expect(banco.ler(`${DA_EMPRESA}/Uso/marcador-${d1}`)).toBeNull();

    const antes = controle.enviados;
    ok(await estoque.depositos.excluir(d1, { transferirParaId: d2 }));
    expect(controle.enviados - antes).toBe(2);
    expect(saldos(banco, d1)).toEqual(Array(20).fill(0));
    expect(saldos(banco, d2)).toEqual(Array(20).fill(2));
    expect(banco.ler(`${DA_EMPRESA}/Depositos/${d1}`)).toMatchObject({ excluido: true });
    expect(banco.ler(`${DA_LOJA}/Configuracoes/estoque`)).toMatchObject({ depositoPadraoId: d2 });
    expect(banco.ler(`${DA_EMPRESA}/Uso/atual`)).toMatchObject({ depositos: 1 });
    expect(banco.ler(`${DA_EMPRESA}/Uso/marcador-${d1}`)).toMatchObject({ depositoId: d1 });
  });

  it('o último depósito ativo da loja não sai (D-96); o que não está no aparelho, também não', async () => {
    const { banco, estoque, controle, preparados, criarComSaldo } = preparar();
    const d1 = await criarComSaldo('Principal', 3, true);
    const antes = banco.caminhos().map((c) => [c, banco.ler(c)]);
    const enviados = controle.enviados;

    expect(await estoque.depositos.excluir(d1)).toMatchObject({
      ok: false,
      erro: { codigo: ULTIMO_DEPOSITO, detalhes: { depositoId: d1 } },
    });
    expect(await estoque.depositos.excluir('nao-existe')).toMatchObject({
      ok: false,
      erro: { codigo: 'documento.inexistente' },
    });
    expect(controle.enviados).toBe(enviados);
    expect(preparados).toEqual([]);
    expect(banco.caminhos().map((c) => [c, banco.ler(c)])).toEqual(antes);
  });

  it('sem rede e com o saldo fora do cache, falha com o motivo e não exclui sem zerar (F14-T05, AF-51)', async () => {
    const { ctx, banco, criarComSaldo } = preparar();
    const d1 = await criarComSaldo('Principal', 2, true);
    await criarComSaldo('Beta', 0);
    // Antes, a leitura sem rede e fora do cache voltava como "sem saldo", e o depósito saía com os saldos.
    const semRede = erroApp('rede.indisponivel');
    const leitor = {
      ...ctx.leitor,
      lerDocumento: async (alvo: Alvo) =>
        alvo.colecao.endsWith('Estoques') ? Promise.reject(semRede) : ctx.leitor.lerDocumento(alvo),
    };
    const semRedeNoEstoque = criarRepositoriosDoEstoqueV2({ ...ctx, leitor });

    expect(await semRedeNoEstoque.depositos.excluir(d1)).toEqual(falha(semRede));
    expect(banco.ler(`${DA_EMPRESA}/Depositos/${d1}`)?.['excluido']).toBe(false);
    expect(saldos(banco, d1)).toEqual([2, 2]);
  });
});
