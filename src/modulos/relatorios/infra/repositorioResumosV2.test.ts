import { describe, expect, it, vi } from 'vitest';

import { criarArmazenamentoDaSessao } from '@plataforma/aplicacao/armazenamentoLocal';
import { criarArmazenamentoEmMemoria, criarRelogioManual } from '@plataforma/infra/adaptadores';
import { criarFonteEmMemoria } from '@plataforma/infra/fonteDeDados';
import { criarBancoEmMemoria } from '@plataforma/infra/unidadeDeTrabalho/memoria';
import { criarRegistroDeColecoes, declararColecao } from '@plataforma/registros/colecoes';
import { COLECAO_DE_RESUMOS } from '../colecoes';
import { criarRepositorioDeResumosV2 } from './repositorioResumosV2';

const COLECOES = criarRegistroDeColecoes([
  COLECAO_DE_RESUMOS,
  declararColecao('empresa', 'Produtos', { dono: 'catalogo' }),
]);

describe('repositorioResumosV2 (F9-T02, F9-T03)', () => {
  it('consulta faixa de dias por __name__, ouve mudanças e guarda cache diário de ranking', async () => {
    const relogio = criarRelogioManual(new Date('2026-12-17T12:00:00Z'));
    const banco = criarBancoEmMemoria(relogio);
    const contexto = { uid: 'u1', empresaId: 'crodiloja', lojaId: 'principal' };
    const sessao = criarFonteEmMemoria(banco, COLECOES).abrirSessao(contexto);
    const armazenamento = criarArmazenamentoDaSessao(criarArmazenamentoEmMemoria(), contexto);

    banco.semear('Empresas/crodiloja/Lojas/principal/Resumos/2026-12-10', { vendas: 1, totalCentavos: 1000 });
    banco.semear('Empresas/crodiloja/Lojas/principal/Resumos/2026-12-17', { vendas: 2, totalCentavos: 2500 });
    banco.semear('Empresas/crodiloja/Lojas/principal/Resumos/2026-11-01', { vendas: 5, totalCentavos: 9000 });

    const repo = criarRepositorioDeResumosV2(sessao.leitor, armazenamento);
    const lista = await repo.consultarPeriodo('2026-12-01', '2026-12-31');
    expect(lista.map((r) => r.totalCentavos)).toEqual([1000, 2500]);

    const aoMudar = vi.fn<() => void>();
    const parar = repo.ouvirPeriodo('2026-12-01', '2026-12-31', aoMudar, () => undefined);
    await Promise.resolve();
    expect(aoMudar).toHaveBeenCalled();
    parar();

    expect(repo.lerCacheRanking('2026-12-17')).toBeNull();
    repo.gravarCacheRanking('2026-12-17', { cat1: 12 });
    expect(repo.lerCacheRanking('2026-12-17')).toEqual({ cat1: 12 });
  });
});
