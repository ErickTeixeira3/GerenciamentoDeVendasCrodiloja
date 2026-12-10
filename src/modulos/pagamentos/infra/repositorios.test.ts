import { describe, expect, it } from 'vitest';

import { aguardarAvisos, criarContextoEmMemoria } from '@plataforma/infra/contextoEmMemoria';
import { DOCUMENTO_DAS_FORMAS } from '../colecoes';
import { formasPadraoParaTelaV1 } from './mapperV1';
import { criarRepositoriosDePagamentos } from './repositorios';

describe('repositório das formas de pagamento', () => {
  it('entrega o padrão enquanto o documento não existe e salva mesclando, sem o histórico vindo da tela', async () => {
    const { banco, ctx } = criarContextoEmMemoria([DOCUMENTO_DAS_FORMAS]);
    const { formas } = criarRepositoriosDePagamentos(ctx);
    const entregas: unknown[] = [];
    formas.ouvirParaTelaV1(
      (c) => entregas.push(c),
      () => undefined,
    );
    await aguardarAvisos();
    expect(entregas).toEqual([formasPadraoParaTelaV1()]);

    expect((await formas.salvar({ pix: { taxa: 0 }, historicoLogs: ['velho'] })).ok).toBe(true);
    const doc = banco.ler('Configuracoes/formasPagamento');
    expect(doc).toMatchObject({ pix: { taxa: 0 }, atualizadoPor: 'u1@teste.local' });
    expect(doc?.['historicoLogs']).toEqual([
      expect.objectContaining({ acao: 'EDICAO', alteracoes: { pix: { taxa: 0 } } }),
    ]);
    expect(entregas.at(-1)).toMatchObject({ pix: { taxa: 0 } });

    expect((await formas.salvar(null)).ok).toBe(true);
  });
});
