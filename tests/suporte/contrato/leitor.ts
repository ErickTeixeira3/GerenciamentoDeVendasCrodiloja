// Contrato do `Leitor` (F15-T01): documentos, versões, consultas, páginas e listeners, nos dois adaptadores.
import { beforeEach, describe, expect, it } from 'vitest';

import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import type { FiltroDeLeitura, Leitor, OrdemDaLeitura, PaginaDeDocumentos } from '@plataforma/infra/leitura';
import type { DadosDaSessao } from '@plataforma/infra/fonteDeDados';

import {
  acompanhar,
  comDatas,
  CONTEXTO,
  DA_LOJA,
  enviarTudo,
  idsDe,
  produto,
  venda,
  VENDAS,
  type AmbienteDoContrato,
  type CriarAmbiente,
} from './ambiente';

const DIA = (n: number) => new Date(Date.UTC(2026, 11, n, 12));
const EM_DESC: OrdemDaLeitura = { campo: 'em', direcao: 'desc' };
const EM_ASC: OrdemDaLeitura = { campo: 'em', direcao: 'asc' };
type Lista = readonly { readonly id: string; readonly dados: Dados }[];

export function contratoDoLeitor(criar: CriarAmbiente): void {
  let amb: AmbienteDoContrato;
  let sessao: DadosDaSessao;
  let leitor: Leitor;
  beforeEach(async () => {
    amb = await criar();
    sessao = amb.fonte.abrirSessao(CONTEXTO);
    leitor = sessao.leitor;
  });

  const semearVendas = async (vendas: Readonly<Record<string, Dados>>) => {
    for (const [id, dados] of Object.entries(vendas)) await amb.semear(`${DA_LOJA}/Vendas/${id}`, dados);
  };
  const gravar = async (id: string, dados: Dados) => {
    const lote = sessao.unidadeDeTrabalho.lote();
    lote.mesclar(venda(id), dados);
    const r = await enviarTudo(lote);
    if (!r.ok) throw new Error(r.erro.codigo);
  };
  const consultar = async (filtros: readonly FiltroDeLeitura[], ordem: OrdemDaLeitura | null = null, limite?: number) =>
    idsDe(await leitor.consultarColecao(VENDAS, filtros, ordem, limite));

  describe('Leitor: um documento', () => {
    it('lerDocumento e lerDoServidor trazem o documento e a versão; o que não existe é null', async () => {
      await semearVendas({ v1: { total: 10, em: DIA(1), mapa: { x: null } } });
      await amb.semear(`${DA_LOJA}/Vendas/v1/Versoes/1`, { total: 9 });
      for (const ler of [leitor.lerDocumento, leitor.lerDoServidor]) {
        expect(comDatas(await ler(venda('v1')))).toEqual({ total: 10, em: DIA(1), mapa: { x: null } });
        expect(await ler({ ...venda('v1'), versao: 1 })).toEqual({ total: 9 });
        expect(await ler({ ...venda('v1'), versao: 2 })).toBeNull();
        expect(await ler(venda('v9'))).toBeNull();
        expect(await ler({ colecao: 'loja/Configuracoes/estoque' })).toBeNull();
      }
    });

    it('lerDoCache traz o que o aparelho gravou, e null para o que não existe', async () => {
      expect(await leitor.lerDoCache(venda('v1'))).toBeNull();
      await gravar('v1', { total: 10 });
      expect(await leitor.lerDoCache(venda('v1'))).toEqual({ total: 10 });
      expect(idsDe(await leitor.lerColecaoDoCache(VENDAS))).toEqual(['v1']);
      expect(await leitor.lerColecaoDoCache('empresa/Produtos')).toEqual([]);
    });

    it('lerVersaoVigente: a última até o instante; antes de todas, a primeira; sem versões, o documento', async () => {
      await semearVendas({ v1: { nome: 'atual' }, v2: { nome: 'só o documento' } });
      await amb.semear(`${DA_LOJA}/Vendas/v1/Versoes/1`, { nome: 'v1', vigenteDesde: DIA(5) });
      await amb.semear(`${DA_LOJA}/Vendas/v1/Versoes/2`, { nome: 'v2', vigenteDesde: DIA(10) });
      const nome = async (id: string, em: Date) => (await leitor.lerVersaoVigente(venda(id), em))?.['nome'];
      expect(await nome('v1', DIA(7))).toBe('v1');
      expect(await nome('v1', DIA(10))).toBe('v2');
      expect(await nome('v1', DIA(1))).toBe('v1');
      expect(await nome('v2', DIA(1))).toBe('só o documento');
      expect(await leitor.lerVersaoVigente(venda('v9'), DIA(1))).toBeNull();
    });

    it('ouvirDocumento: null enquanto não existe, o documento a cada gravação, e nada depois de parar', async () => {
      const tela = acompanhar<Dados | null>((m, f) => leitor.ouvirDocumento(venda('v1'), m, f));
      await expect.poll(tela.ultimo).toBeNull();
      await gravar('v1', { total: 1 });
      await expect.poll(tela.ultimo).toEqual({ total: 1 });
      tela.parar();
      await gravar('v1', { total: 2 });
      expect(await leitor.lerDocumento(venda('v1'))).toEqual({ total: 2 });
      expect(tela.ultimo()).toEqual({ total: 1 });
      expect(tela.falhas).toEqual([]);
    });
  });

  describe('Leitor: consultas', () => {
    it('ordena pelo campo, com o empate pelo id no mesmo sentido, e deixa de fora quem não tem o campo', async () => {
      await semearVendas({ a: { em: DIA(1) }, b: { em: DIA(2) }, c: { em: DIA(2) }, d: { em: DIA(3) }, e: { x: 1 } });
      expect(await consultar([], EM_ASC)).toEqual(['a', 'b', 'c', 'd']);
      expect(await consultar([], EM_DESC)).toEqual(['d', 'c', 'b', 'a']);
      expect(await consultar([], EM_DESC, 2)).toEqual(['d', 'c']);
      expect(await consultar([])).toEqual(['a', 'b', 'c', 'd', 'e']);
    });

    it('a coleção não traz as subcoleções nem as de outra loja', async () => {
      await semearVendas({ a: { n: 1 } });
      await amb.semear(`${DA_LOJA}/Vendas/a/Versoes/1`, { n: 1 });
      await amb.semear('Empresas/emp1/Lojas/loja2/Vendas/z', { n: 1 });
      await amb.semear('Empresas/emp2/Lojas/loja1/Vendas/y', { n: 1 });
      expect(await consultar([])).toEqual(['a']);
      expect(await leitor.contarColecao(VENDAS)).toBe(1);
      expect(comDatas((await leitor.consultarColecao(VENDAS, []))[0]?.dados ?? null)).toEqual({ n: 1 });
      expect(await leitor.consultarColecao('empresa/Produtos', [])).toEqual([]);
    });

    it('a faixa sem ordem vem pela ordem do campo filtrado; o filtro de id e o campo com ponto valem', async () => {
      await semearVendas({
        '2026-12-01': { total: 30, lojas: { l1: 'gerente' }, em: DIA(1) },
        '2026-12-02': { total: 10, lojas: { l2: 'vendedor' }, em: DIA(2) },
        '2026-12-03': { total: 20, em: DIA(3) },
      });
      expect(await consultar([{ campo: 'total', op: '>=', valor: 20 }])).toEqual(['2026-12-03', '2026-12-01']);
      expect(
        await consultar([
          { campo: 'em', op: '>=', valor: DIA(2) },
          { campo: 'em', op: '<', valor: DIA(3) },
        ]),
      ).toEqual(['2026-12-02']);
      expect(
        await consultar([
          { campo: '__name__', op: '>=', valor: '2026-12-01' },
          { campo: '__name__', op: '<=', valor: '2026-12-02' },
        ]),
      ).toEqual(['2026-12-01', '2026-12-02']);
      expect(await consultar([{ campo: 'lojas.l1', op: 'in', valor: ['gerente', 'vendedor'] }])).toEqual([
        '2026-12-01',
      ]);
    });

    it('igualdade, null, listas e in; a faixa só compara valores do mesmo tipo', async () => {
      await semearVendas({
        a: { status: 'ativa', cats: ['c1', 'c2'], regra: null, n: 5 },
        b: { status: 'cancelada', cats: ['c2'], n: '5' },
        c: { status: 'ativa', cats: [], regra: 'r1', n: 7 },
      });
      expect(await consultar([{ campo: 'status', op: '==', valor: 'ativa' }])).toEqual(['a', 'c']);
      expect(await consultar([{ campo: 'regra', op: '==', valor: null }])).toEqual(['a']);
      expect(await consultar([{ campo: 'cats', op: 'array-contains', valor: 'c2' }])).toEqual(['a', 'b']);
      expect(await consultar([{ campo: 'cats', op: 'array-contains-any', valor: ['c1', 'c9'] }])).toEqual(['a']);
      expect(await consultar([{ campo: 'status', op: 'in', valor: ['ativa', 'cancelada'] }])).toEqual(['a', 'b', 'c']);
      expect(await consultar([{ campo: 'n', op: '>', valor: 1 }])).toEqual(['a', 'c']);
      expect(await leitor.contarColecao(VENDAS, [{ campo: 'status', op: '==', valor: 'ativa' }])).toBe(2);
      expect(await leitor.contarColecao(VENDAS, [{ campo: 'status', op: '==', valor: 'x' }])).toBe(0);
    });

    it('as páginas seguem o cursor sem repetir nem pular, mesmo com empate no campo da ordem', async () => {
      const em = (n: number) => ({ em: DIA(n), status: 'ativa' });
      await semearVendas({ a: em(1), b: em(2), c: em(2), d: em(2), e: em(3), x: { em: DIA(3), status: 'cancelada' } });
      const paginas: (readonly string[] | undefined)[] = [];
      let cursor: unknown = null;
      for (let i = 0; i < 4; i += 1) {
        const pagina: PaginaDeDocumentos = await leitor.consultarColecaoPaginada(VENDAS, {
          filtros: [{ campo: 'status', op: '==', valor: 'ativa' }],
          ordem: EM_DESC,
          limite: 2,
          cursor,
        });
        paginas.push(idsDe(pagina.documentos));
        expect(pagina.temMais).toBe(pagina.proximoCursor !== null);
        cursor = pagina.proximoCursor;
        if (!pagina.temMais) break;
      }
      expect(paginas).toEqual([['e', 'd'], ['c', 'b'], ['a']]);
    });
  });

  describe('Leitor: listeners', () => {
    it('ouvirColecao entrega a lista em ordem e de novo a cada gravação, até parar', async () => {
      await semearVendas({ a: { em: DIA(1) }, b: { em: DIA(2) } });
      const tela = acompanhar<Lista>((m, f) => leitor.ouvirColecao(VENDAS, EM_DESC, m, f));
      await expect.poll(() => idsDe(tela.ultimo())).toEqual(['b', 'a']);
      await gravar('c', { em: DIA(3) });
      await expect.poll(() => idsDe(tela.ultimo())).toEqual(['c', 'b', 'a']);
      tela.parar();
      await gravar('d', { em: DIA(4) });
      expect(idsDe(tela.ultimo())).toEqual(['c', 'b', 'a']);
      expect(tela.falhas).toEqual([]);
    });

    it('ouvirColecaoComFiltros: o documento entra e sai da lista conforme o filtro', async () => {
      await semearVendas({ a: { status: 'ativa', em: DIA(1) }, b: { status: 'ativa', em: DIA(2) } });
      const tela = acompanhar<Lista>((m, f) =>
        leitor.ouvirColecaoComFiltros(VENDAS, [{ campo: 'status', op: '==', valor: 'ativa' }], EM_ASC, m, f),
      );
      await expect.poll(() => idsDe(tela.ultimo())).toEqual(['a', 'b']);
      await gravar('a', { status: 'cancelada' });
      await expect.poll(() => idsDe(tela.ultimo())).toEqual(['b']);
      tela.parar();
    });

    it('ouvirFiltrosComSincronia avisa quando o resultado está em dia com o servidor, mesmo vazio', async () => {
      const filtros: readonly FiltroDeLeitura[] = [{ campo: 'em', op: '>', valor: DIA(1) }];
      const tela = acompanhar<{ readonly ids: readonly string[] | undefined; readonly emDia: boolean }>((m, f) =>
        leitor.ouvirFiltrosComSincronia(VENDAS, filtros, (docs, emDia) => m({ ids: idsDe(docs), emDia }), f),
      );
      await expect.poll(tela.ultimo).toEqual({ ids: [], emDia: true });
      await gravar('b', { em: DIA(2) });
      await expect.poll(tela.ultimo).toEqual({ ids: ['b'], emDia: true });
      tela.parar();

      await gravar('c', { em: DIA(3) });
      const emOrdem = acompanhar<Lista>((m, f) => leitor.ouvirFiltrosComSincronia(VENDAS, filtros, m, f, EM_DESC));
      await expect.poll(() => idsDe(emOrdem.ultimo())).toEqual(['c', 'b']);
      emOrdem.parar();
    });

    it('ouvirColecaoNoCache mostra o que o aparelho grava, também sem rede', async () => {
      const tela = acompanhar<Lista>((m, f) => leitor.ouvirColecaoNoCache(VENDAS, m, f));
      await expect.poll(() => idsDe(tela.ultimo())).toEqual([]);
      await gravar('a', { n: 1 });
      await expect.poll(() => idsDe(tela.ultimo())).toEqual(['a']);
      await amb.semRede();
      const lote = sessao.unidadeDeTrabalho.lote();
      lote.criar(venda('b'), { n: 2 });
      const envio = lote.enviar();
      await expect.poll(() => idsDe(tela.ultimo())).toEqual(['a', 'b']);
      await amb.comRede();
      expect(envio.ok && (await envio.valor.noServidor).ok).toBe(true);
      tela.parar();
    });

    it('ouvirPagina entrega a primeira página, com o cursor da seguinte, e de novo a cada gravação', async () => {
      await semearVendas({ a: { em: DIA(1) }, b: { em: DIA(2) }, c: { em: DIA(3) } });
      const opcoes = { filtros: [], ordem: EM_DESC, limite: 2 };
      let emDia = false;
      const tela = acompanhar<PaginaDeDocumentos>((m, f) =>
        leitor.ouvirPagina(
          VENDAS,
          opcoes,
          (pagina, sincronizado) => {
            emDia = sincronizado;
            m(pagina);
          },
          f,
        ),
      );
      await expect.poll(() => idsDe(tela.ultimo()?.documentos)).toEqual(['c', 'b']);
      await expect.poll(() => emDia).toBe(true);
      const seguinte = await leitor.consultarColecaoPaginada(VENDAS, {
        ...opcoes,
        cursor: tela.ultimo()?.proximoCursor,
      });
      expect([idsDe(seguinte.documentos), seguinte.temMais]).toEqual([['a'], false]);
      await gravar('d', { em: DIA(4) });
      await expect.poll(() => idsDe(tela.ultimo()?.documentos)).toEqual(['d', 'c']);
      expect(tela.ultimo()?.temMais).toBe(true);
      tela.parar();
    });
  });

  describe('Leitor: cada sessão só lê o que é dela (D-25, D-56)', () => {
    it('a sessão da empresa recusa a coleção de loja, e o leitor global, as de empresa e de loja', async () => {
      await amb.semear('Planos/interno', { nome: 'Interno' });
      const global = amb.fonte.leitorGlobal();
      expect(idsDe(await global.consultarColecao('global/Planos', []))).toEqual(['interno']);
      const daEmpresa = amb.fonte.abrirEmpresa('emp1').leitor;
      expect(await daEmpresa.lerDocumento(produto('p1'))).toBeNull();
      await expect(async () => daEmpresa.lerDocumento(venda('v1'))).rejects.toBeTruthy();
      await expect(async () => global.lerDocumento(produto('p1'))).rejects.toBeTruthy();
    });
  });
}
