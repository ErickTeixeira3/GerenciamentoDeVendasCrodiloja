import { describe, expect, it } from 'vitest';

import { aguardarAvisos, criarContextoEmMemoria } from '@plataforma/infra/contextoEmMemoria';
import { COLECAO_DE_REGRAS } from '../colecoes';
import { criarRepositoriosDaPrecificacao } from './repositorios';

type Log = { acao: string; detalhes: string; alteracoes?: unknown };
const ultimoLog = (doc: Record<string, unknown> | null) => ((doc?.['historicoLogs'] ?? []) as Log[]).at(-1);

describe('repositório de regras de preço', () => {
  it('cria ativa por padrão, atualiza contando os preços personalizados, pausa e exclui desativando', async () => {
    const { banco, ctx } = criarContextoEmMemoria([COLECAO_DE_REGRAS]);
    const { regras } = criarRepositoriosDaPrecificacao(ctx);
    await regras.criar({ origemNome: 'Feira', comissaoPadrao: 10 });
    await regras.criar({ origemId: 'o2', ativo: false });
    await regras.criar({});
    expect(banco.ler('RegrasPreco/id-1')).toMatchObject({ ativo: true, comissaoPadrao: 10 });
    expect(banco.ler('RegrasPreco/id-2')).toMatchObject({ ativo: false });
    expect(ultimoLog(banco.ler('RegrasPreco/id-2'))?.detalhes).toBe('Regra de preço criada para origem "o2"');

    await regras.atualizar('id-1', { origemNome: 'Feira', precosPorProduto: { p1: 1, p2: 2 } });
    expect(ultimoLog(banco.ler('RegrasPreco/id-1'))).toMatchObject({
      detalhes: 'Regra de preço "Feira" atualizada',
      alteracoes: { qtdCategoriasCustom: 0, qtdColecoesCustom: 0, qtdProdutosCustom: 2 },
    });
    await regras.atualizar('id-3', {});
    expect(ultimoLog(banco.ler('RegrasPreco/id-3'))?.detalhes).toBe('Regra de preço "id-3" atualizada');

    await regras.alternarAtivo('id-1', true);
    expect(ultimoLog(banco.ler('RegrasPreco/id-1'))?.detalhes).toBe('Regra de preço pausada');
    await regras.alternarAtivo('id-1', false);
    expect(ultimoLog(banco.ler('RegrasPreco/id-1'))?.detalhes).toBe('Regra de preço ativada');
    await regras.excluir('id-2');
    expect(banco.ler('RegrasPreco/id-2')).toMatchObject({ excluido: true, ativo: false });

    let tela: Record<string, unknown>[] = [];
    regras.ouvirParaTelaV1(
      (l) => (tela = l),
      () => undefined,
    );
    await aguardarAvisos();
    expect(tela.map((r) => r['id'])).toEqual(['id-1', 'id-3']);
  });
});
