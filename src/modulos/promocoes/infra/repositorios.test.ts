import { describe, expect, it } from 'vitest';

import { aguardarAvisos, criarContextoEmMemoria } from '@plataforma/infra/contextoEmMemoria';
import { COLECAO_DE_PROMOCOES } from '../colecoes';
import { criarRepositoriosDePromocoes } from './repositorios';

type Log = { acao: string; detalhes: string; alteracoes?: unknown };
const ultimoLog = (doc: Record<string, unknown> | null) => ((doc?.['historicoLogs'] ?? []) as Log[]).at(-1);

describe('repositório de promoções', () => {
  it('cria ativa por padrão, atualiza, pausa e exclui desativando', async () => {
    const { banco, ctx } = criarContextoEmMemoria([COLECAO_DE_PROMOCOES]);
    const { promocoes } = criarRepositoriosDePromocoes(ctx);
    await promocoes.criar({ nome: 'Leve 3', tipoAlvo: 'produto', quantidadeMinima: 3, valorDesconto: 10 });
    await promocoes.criar({ ativo: false });
    expect(banco.ler('Promocoes/id-1')).toMatchObject({ ativo: true });
    expect(ultimoLog(banco.ler('Promocoes/id-1'))).toMatchObject({
      detalhes: 'Promoção "Leve 3" criada',
      alteracoes: { nome: 'Leve 3', tipoAlvo: 'produto', quantidadeMinima: 3, valorDesconto: 10 },
    });
    expect(banco.ler('Promocoes/id-2')).toMatchObject({ ativo: false });
    expect(ultimoLog(banco.ler('Promocoes/id-2'))?.detalhes).toBe('Promoção "" criada');

    await promocoes.atualizar('id-1', { nome: 'Leve 4' });
    expect(ultimoLog(banco.ler('Promocoes/id-1'))?.detalhes).toBe('Promoção "Leve 4" atualizada');
    await promocoes.atualizar('id-2', {});
    expect(ultimoLog(banco.ler('Promocoes/id-2'))?.detalhes).toBe('Promoção "id-2" atualizada');
    await promocoes.alternarAtivo('id-1', true);
    expect(ultimoLog(banco.ler('Promocoes/id-1'))?.detalhes).toBe('Promoção pausada');
    await promocoes.alternarAtivo('id-1', false);
    expect(ultimoLog(banco.ler('Promocoes/id-1'))?.detalhes).toBe('Promoção ativada');
    await promocoes.excluir('id-2');
    expect(banco.ler('Promocoes/id-2')).toMatchObject({ excluido: true, ativo: false });

    let tela: Record<string, unknown>[] = [];
    promocoes.ouvirParaTelaV1(
      (l) => (tela = l),
      () => undefined,
    );
    await aguardarAvisos();
    expect(tela.map((p) => p['id'])).toEqual(['id-1']);
  });
});
