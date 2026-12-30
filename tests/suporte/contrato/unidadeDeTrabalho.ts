// Contrato da `UnidadeDeTrabalho` (F15-T01): lote e transação, nos dois adaptadores.
import { beforeEach, describe, expect, it } from 'vitest';

import {
  horaDoServidor,
  incremento,
  LIMITE_DO_LOTE,
  unirAoArray,
  type UnidadeDeTrabalho,
} from '@plataforma/aplicacao/unidadeDeTrabalho';
import { erroApp, falha, sucesso } from '@plataforma/dominio/erros';

import {
  acompanhar,
  CONTEXTO,
  DA_EMPRESA,
  DA_LOJA,
  enviarTudo,
  produto,
  PRODUTOS,
  venda,
  type AmbienteDoContrato,
  type CriarAmbiente,
} from './ambiente';

export function contratoDaUnidadeDeTrabalho(criar: CriarAmbiente): void {
  let amb: AmbienteDoContrato;
  let uow: UnidadeDeTrabalho;
  beforeEach(async () => {
    amb = await criar();
    uow = amb.fonte.abrirSessao(CONTEXTO).unidadeDeTrabalho;
  });
  const P1 = `${DA_EMPRESA}/Produtos/p1`;

  describe('UnidadeDeTrabalho: lote', () => {
    it('criar grava o documento inteiro, a versão em Versoes/{n} e a hora do servidor; ponto na chave é só nome', async () => {
      const lote = uow.lote();
      lote.criar(produto('p1'), { nome: 'Botton', 'a.b': 1, mapa: { x: null }, em: horaDoServidor() });
      lote.criar({ ...produto('p1'), versao: 1 }, { nome: 'Botton' });
      lote.criar({ colecao: 'loja/Configuracoes/estoque' }, { depositoPadraoId: 'd1' });
      expect(lote.operacoes).toBe(3);
      expect(await enviarTudo(lote)).toEqual(sucesso(undefined));
      expect(await amb.ler(P1)).toEqual({ nome: 'Botton', 'a.b': 1, mapa: { x: null }, em: expect.any(Date) as Date });
      expect(await amb.ler(`${P1}/Versoes/1`)).toEqual({ nome: 'Botton' });
      expect(await amb.ler(`${DA_LOJA}/Configuracoes/estoque`)).toEqual({ depositoPadraoId: 'd1' });
    });

    it('mesclar mescla os mapas, troca listas e mapas vazios, e cria o documento que falta', async () => {
      await amb.semear(P1, { nome: 'Botton', saldo: { d1: 2, d2: 5 }, lista: [1, 2], vazio: { x: 1 } });
      const lote = uow.lote();
      lote.mesclar(produto('p1'), { saldo: { d1: incremento(-3), d3: 1 }, lista: [3], vazio: {}, 'saldo.d2': 9 });
      lote.mesclar(produto('p2'), { saldo: { d1: incremento(4) } });
      expect(await enviarTudo(lote)).toEqual(sucesso(undefined));
      expect(await amb.ler(P1)).toEqual({
        nome: 'Botton',
        saldo: { d1: -1, d2: 5, d3: 1 },
        lista: [3],
        vazio: {},
        'saldo.d2': 9,
      });
      expect(await amb.ler(`${DA_EMPRESA}/Produtos/p2`)).toEqual({ saldo: { d1: 4 } });
    });

    it('atualizarParcial: a chave com ponto é o campo do mapa, que nasce se faltar; o resto do documento fica', async () => {
      await amb.semear(P1, { nome: 'Botton', saldo: { d1: 2 }, mapa: { a: 1, b: 2 } });
      const lote = uow.lote();
      lote.atualizarParcial(produto('p1'), { 'saldo.d2': 7, 'novo.x': 1, mapa: { c: 3 } });
      expect(await enviarTudo(lote)).toEqual(sucesso(undefined));
      expect(await amb.ler(P1)).toEqual({ nome: 'Botton', saldo: { d1: 2, d2: 7 }, novo: { x: 1 }, mapa: { c: 3 } });
    });

    it('incrementar soma, começa do zero no campo que falta e leva os extras; unirAoArray não repete', async () => {
      await amb.semear(P1, { estoque: 5, logs: [{ a: 1 }], nome: 'Botton' });
      const lote = uow.lote();
      lote.incrementar(
        produto('p1'),
        { estoque: -2, 'saldo.d1': 3 },
        { logs: unirAoArray({ a: 1 }, { a: 2 }), em: horaDoServidor() },
      );
      expect(await enviarTudo(lote)).toEqual(sucesso(undefined));
      expect(await amb.ler(P1)).toEqual({
        estoque: 3,
        saldo: { d1: 3 },
        logs: [{ a: 1 }, { a: 2 }],
        nome: 'Botton',
        em: expect.any(Date) as Date,
      });
    });

    it('duas escritas no mesmo documento valem na ordem do lote', async () => {
      const lote = uow.lote();
      lote.criar(produto('p1'), { n: 1, nome: 'A' });
      lote.incrementar(produto('p1'), { n: 2 }, { nome: 'B' });
      lote.mesclar(produto('p1'), { n: incremento(3) });
      expect(await enviarTudo(lote)).toEqual(sucesso(undefined));
      expect(await amb.ler(P1)).toEqual({ n: 6, nome: 'B' });
    });

    it('é atômico: a atualização de um documento que não existe recusa o lote inteiro', async () => {
      await amb.semear(P1, { n: 1 });
      const lote = uow.lote();
      lote.atualizarParcial(produto('p1'), { n: 2 });
      lote.atualizarParcial(produto('nao-existe'), { n: 2 });
      expect(await enviarTudo(lote)).toMatchObject({ ok: false, erro: { codigo: 'documento.inexistente' } });
      expect(await amb.ler(P1)).toEqual({ n: 1 });
      expect(await amb.ler(`${DA_EMPRESA}/Produtos/nao-existe`)).toBeNull();
    });

    it.each([
      ['undefined num campo', { nome: undefined }],
      ['undefined dentro de um mapa', { mapa: { x: undefined } }],
      ['undefined dentro de uma lista', { lista: [{ x: undefined }] }],
      ['lista dentro de lista', { lista: [[1]] }],
      ['hora do servidor dentro de lista', { lista: [horaDoServidor()] }],
    ])(
      'dado que o banco não aceita (%s): dados.invalidos no aparelho, sem gravar nada do lote',
      async (_nome, dados) => {
        const lote = uow.lote();
        lote.criar(produto('p2'), { nome: 'vizinho' });
        lote.criar(produto('p1'), dados);
        expect(lote.enviar()).toMatchObject({ ok: false, erro: { codigo: 'dados.invalidos' } });
        expect(await amb.ler(P1)).toBeNull();
        expect(await amb.ler(`${DA_EMPRESA}/Produtos/p2`)).toBeNull();
      },
    );

    it('lote vazio é sucesso; acima do limite é recusado antes de gravar; depois do envio, não aceita escrita', async () => {
      expect(await enviarTudo(uow.lote())).toEqual(sucesso(undefined));
      const grande = uow.lote();
      for (let i = 0; i <= LIMITE_DO_LOTE; i += 1) grande.mesclar(produto(`p${i}`), { i });
      expect(grande.enviar()).toEqual(
        falha(erroApp('lote.grandeDemais', { detalhes: { operacoes: LIMITE_DO_LOTE + 1, limite: LIMITE_DO_LOTE } })),
      );
      expect(await amb.ler(`${DA_EMPRESA}/Produtos/p0`)).toBeNull();
      expect(() => grande.mesclar(produto('p1'), {})).toThrow('depois do envio');
    });

    it('coleção não declarada e id inválido são erro de programação, e não gravação em outro lugar', () => {
      const semColecao = uow.lote();
      semColecao.criar({ colecao: 'empresa/NaoDeclarada', id: 'x' }, { a: 1 });
      const idInvalido = uow.lote();
      idInvalido.criar(produto('a/b'), { a: 1 });
      for (const lote of [semColecao, idInvalido]) {
        expect(lote.enviar()).toMatchObject({ ok: false, erro: { codigo: 'erro.inesperado' } });
      }
    });

    it('sem rede: o aparelho mostra na hora, a confirmação espera, e tudo sobe quando a conexão volta', async () => {
      await amb.semRede();
      const lote = uow.lote();
      lote.criar(venda('v1'), { total: 10, em: horaDoServidor() });
      const envio = lote.enviar();
      if (!envio.ok) throw new Error(envio.erro.codigo);
      let confirmado = false;
      void envio.valor.noServidor.then(() => (confirmado = true));
      const tela = acompanhar<unknown>((m, f) =>
        amb.fonte.abrirSessao(CONTEXTO).leitor.ouvirDocumento(venda('v1'), m, f),
      );
      await expect.poll(tela.ultimo).toMatchObject({ total: 10 });
      expect(confirmado).toBe(false);
      await amb.comRede();
      expect(await envio.valor.noServidor).toEqual(sucesso(undefined));
      expect(await amb.ler(`${DA_LOJA}/Vendas/v1`)).toEqual({ total: 10, em: expect.any(Date) as Date });
      tela.parar();
    });
  });

  describe('UnidadeDeTrabalho: transação', () => {
    const V1 = `${DA_LOJA}/Vendas/v1`;

    it('lê, confere a versão (ausente vale 0) e grava só no fim, devolvendo o valor do caso de uso', async () => {
      await amb.semear(V1, { status: 'ativa', versao: 2 });
      await amb.semear(P1, { nome: 'Botton' });
      const r = await uow.emTransacao(async (t) => {
        const lida = await t.exigirVersao(venda('v1'), 2);
        const semVersao = await t.exigirVersao(produto('p1'), 0);
        if (!lida.ok || !semVersao.ok) return lida.ok ? semVersao : lida;
        const naoExiste = await t.ler(venda('v9'));
        t.atualizarParcial(venda('v1'), { status: 'cancelada', versao: incremento(1) });
        t.criar({ ...venda('v1'), versao: 3 }, { ...lida.valor, versao: 3 });
        // A escrita ainda não vale para as leituras da própria transação.
        return sucesso({ status: lida.valor['status'], naoExiste });
      });
      expect(r).toEqual(sucesso({ status: 'ativa', naoExiste: null }));
      expect(await amb.ler(V1)).toEqual({ status: 'cancelada', versao: 3 });
      expect(await amb.ler(`${V1}/Versoes/3`)).toEqual({ status: 'ativa', versao: 3 });
    });

    it('não grava nada quando o caso de uso devolve falha, a versão não confere ou o documento não existe', async () => {
      await amb.semear(V1, { status: 'ativa', versao: 2 });
      const tentar = (id: string, versao: number) =>
        uow.emTransacao(async (t) => {
          t.mesclar(venda('v1'), { status: 'mudou' });
          return t.exigirVersao(venda(id), versao);
        });
      expect(await tentar('v1', 1)).toEqual(
        falha(erroApp('concorrencia.conflito', { detalhes: { ...venda('v1'), versaoEsperada: 1, versaoAtual: 2 } })),
      );
      expect(await tentar('v9', 1)).toEqual(falha(erroApp('documento.inexistente', { detalhes: { ...venda('v9') } })));
      expect(
        await uow.emTransacao(async (t) => {
          t.mesclar(venda('v1'), { status: 'mudou' });
          return Promise.resolve(falha(erroApp('vendas.jaCancelada')));
        }),
      ).toEqual(falha(erroApp('vendas.jaCancelada')));
      expect(await amb.ler(V1)).toEqual({ status: 'ativa', versao: 2 });
    });

    it('a gravação recusada no fim vira falha: documento que não existe e dado que o banco não aceita', async () => {
      const gravar = (id: string, dados: Record<string, unknown>) =>
        uow.emTransacao(async (t) => {
          t.mesclar(venda('v1'), { ok: true });
          t.atualizarParcial(venda(id), dados);
          return Promise.resolve(sucesso(1));
        });
      expect(await gravar('v9', { a: 1 })).toMatchObject({ ok: false, erro: { codigo: 'documento.inexistente' } });
      expect(await gravar('v1', { a: undefined })).toMatchObject({ ok: false, erro: { codigo: 'dados.invalidos' } });
      expect(await amb.ler(V1)).toBeNull();
    });

    it('o erro lançado no meio vira falha: o ErroApp como veio, e outro erro como erro.inesperado', async () => {
      const erro = erroApp('vendas.jaCancelada');
      const lancar = (causa: unknown) =>
        uow.emTransacao<number>(async (t) => {
          t.criar(venda('v1'), { a: 1 });
          return Promise.reject(causa as Error);
        });
      expect(await lancar(erro)).toEqual(falha(erro));
      expect(await lancar(new Error('quebrou'))).toMatchObject({ ok: false, erro: { codigo: 'erro.inesperado' } });
      expect(await amb.ler(V1)).toBeNull();
    });
  });

  describe('UnidadeDeTrabalho: cada sessão no seu lugar (D-25, D-56)', () => {
    it('empresa, loja e global gravam cada um no próprio caminho; fora do escopo, é recusado', async () => {
      const outra = amb.fonte.abrirSessao({ empresaId: 'emp2', lojaId: 'loja9' });
      const lote = outra.unidadeDeTrabalho.lote();
      lote.criar(venda('v1'), { de: 'emp2' });
      expect(await enviarTudo(lote)).toEqual(sucesso(undefined));
      expect(await amb.ler('Empresas/emp2/Lojas/loja9/Vendas/v1')).toEqual({ de: 'emp2' });
      expect(await amb.ler(`${DA_LOJA}/Vendas/v1`)).toBeNull();

      const daEmpresa = amb.fonte.abrirEmpresa('emp1').unidadeDeTrabalho;
      const semLoja = daEmpresa.lote();
      semLoja.criar(venda('v1'), { a: 1 });
      expect(semLoja.enviar()).toMatchObject({ ok: false });
      const global = amb.fonte.unidadeGlobal();
      const plano = global.lote();
      plano.criar({ colecao: 'global/Planos', id: 'interno' }, { nome: 'Interno' });
      expect(await enviarTudo(plano)).toEqual(sucesso(undefined));
      expect(await amb.ler('Planos/interno')).toEqual({ nome: 'Interno' });
      const deEmpresa = global.lote();
      deEmpresa.criar({ colecao: PRODUTOS, id: 'p1' }, { a: 1 });
      expect(deEmpresa.enviar()).toMatchObject({ ok: false });
    });
  });
}
