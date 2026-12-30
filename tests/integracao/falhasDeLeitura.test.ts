// Falha de leitura com motivo, no emulador (F14-T05; AF-31, AF-51; plano §4.4): sem rede, o leitor usa o cache do
// aparelho. O que ele já leu volta do cache, e o que ele sabe que não existe volta como "não existe"; o que nunca leu
// falha com `rede.indisponivel`. Antes, essa falha virava "não existe", e uma venda pendente que já estava no banco
// podia ser recusada na conferência (`vendas.existe`).
// Desde a F15-T05.c (AF-62), também as consultas: o `getDocs` do SDK não falha sem rede, devolve o que o aparelho tem.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { TODAS_AS_ORIGENS } from '@modulos/vendas/publico/dominio';
import { criarAparelho, EMPRESA, limparEmulador, metaV2, portaSemServidor, type Aparelho } from './suporte';

let a: Aparelho;

beforeAll(() => {
  a = criarAparelho();
});
afterAll(async () => {
  await a.encerrar();
});
beforeEach(() => limparEmulador());

describe('falha de leitura com motivo (F14-T05)', () => {
  it('sem rede: o lido volta do cache, o inexistente conhecido é null, e o nunca lido falha com rede.indisponivel', async () => {
    const leitor = a.sessao.dados.leitor;
    const loja = { colecao: 'empresa/Lojas', id: 'principal' };
    const inexistente = { colecao: 'loja/Vendas', id: 'venda-que-nao-existe' };
    expect(await leitor.lerDocumento(loja)).toMatchObject({ nome: expect.any(String) as unknown });
    expect(await leitor.lerDocumento(inexistente)).toBeNull();

    await a.semRede();
    try {
      expect(await leitor.lerDocumento(loja)).toMatchObject({ nome: expect.any(String) as unknown });
      expect(await leitor.lerDocumento(inexistente)).toBeNull();
      await expect(leitor.lerDocumento({ colecao: 'loja/Vendas', id: 'venda-nunca-lida' })).rejects.toMatchObject({
        codigo: 'rede.indisponivel',
      });
      // Só do cache, o que está fora dele é null, sem falhar.
      expect(await leitor.lerDoCache({ colecao: 'loja/Vendas', id: 'venda-nunca-lida' })).toBeNull();
    } finally {
      await a.comRede();
    }
  });

  it('[AF-62 corrigido] sem rede, a consulta falha com o motivo, em vez de trazer vazio ou só o que o aparelho tem', async () => {
    const b = criarAparelho();
    try {
      const { leitor } = b.sessao.dados;
      await b.semear(`${EMPRESA}/Lojas/segunda`, {
        ...metaV2(),
        nome: 'Segunda',
        situacao: 'ativa',
        localizacao: { pais: 'BR', moeda: 'BRL', idioma: 'pt-BR', fusoHorario: 'America/Sao_Paulo' },
        marca: { logo: null, tema: 'padrao' },
      });
      // O aparelho só leu uma das duas lojas, e nunca leu os convites.
      expect(await leitor.lerDocumento({ colecao: 'empresa/Lojas', id: 'principal' })).not.toBeNull();
      const semRede = { codigo: 'rede.indisponivel' };
      const pagina = { filtros: [], limite: 10 };
      await b.semRede();
      await expect(leitor.consultarColecao('empresa/Lojas', [])).rejects.toMatchObject(semRede);
      await expect(leitor.consultarColecao('empresa/Convites', [])).rejects.toMatchObject(semRede);
      await expect(leitor.consultarColecaoPaginada('empresa/Lojas', pagina)).rejects.toMatchObject(semRede);
      const versao = leitor.lerVersaoVigente({ colecao: 'empresa/Lojas', id: 'principal' }, new Date());
      await expect(versao).rejects.toMatchObject(semRede);
      // O lucro do período não sai só com as vendas do aparelho.
      const filtro = {
        origemId: TODAS_AS_ORIGENS,
        inicio: '2026-12-01',
        fim: '2026-12-20',
        categorias: [],
        colecoes: [],
      };
      await expect(b.sessao.relatorios!.indicadores.calcularLucro(filtro)).rejects.toMatchObject(semRede);

      await b.comRede();
      expect((await leitor.consultarColecao('empresa/Lojas', [])).map((d) => d.id)).toEqual(['principal', 'segunda']);
      expect(await leitor.consultarColecao('empresa/Convites', [])).toEqual([]);
      expect(await leitor.contarColecao('empresa/Lojas')).toBe(2);
    } finally {
      await b.encerrar();
    }
    // A contagem não passa pelo canal que o `semRede` fecha: a falta de rede dela é uma porta sem servidor.
    const isolado = criarAparelho(await portaSemServidor());
    try {
      await expect(isolado.sessao.dados.leitor.contarColecao('empresa/Lojas')).rejects.toMatchObject({
        codigo: 'rede.indisponivel',
      });
    } finally {
      await isolado.encerrar();
    }
  }, 120_000);

  it('[AF-62 corrigido] sem rede, o histórico mostra as vendas que o aparelho tem; sem nenhuma, diz o motivo', async () => {
    const b = criarAparelho();
    try {
      const filtro = { origemId: TODAS_AS_ORIGENS, inicio: '', fim: '', categorias: [], colecoes: [] };
      const combinado = { ...filtro, origemId: 'o1', categorias: ['c1'] };
      await b.semRede();
      for (const f of [filtro, combinado]) {
        const aoMudar = vi.fn<() => void>();
        const falhas: unknown[] = [];
        const parar = b.sessao.vendasConsulta.ouvirPrimeiraPagina(f, aoMudar, (erro) => falhas.push(erro));
        await expect.poll(() => falhas).toMatchObject([{ codigo: 'rede.indisponivel' }]);
        expect(aoMudar).not.toHaveBeenCalled();
        // Quando a rede volta, a lista vazia é a do servidor.
        await b.comRede();
        await expect.poll(() => aoMudar.mock.calls.length).toBeGreaterThan(0);
        parar();
        await b.semRede();
      }
    } finally {
      await b.encerrar();
    }
  });
});
