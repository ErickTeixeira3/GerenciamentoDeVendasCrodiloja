// Correções da Fase 11 no emulador, com `firestore.rules` v2 (D-85): cada caso reproduz um achado da auditoria
// (`08-auditoria-de-conformidade.md`) que falhava antes da correção. Dados sintéticos.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { UnidadeDeTrabalho } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { PLANO_INTERNO } from '@plataforma/assinatura/assinatura';
import { erroApp, falha } from '@plataforma/dominio/erros';
import type { FonteDeDados } from '@plataforma/infra/fonteDeDados';
import { EMPRESA, LOJA, criarAparelho, esperarAviso, limparEmulador, metaV2, type Aparelho } from './suporte';

let a: Aparelho;
beforeAll(() => {
  a = criarAparelho();
});
afterAll(async () => {
  await a.encerrar();
});

const WEBP_1X1 = 'data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA=';

const produtoV2 = (id: string, nome: string, precoCentavos: number) => ({
  ...metaV2(),
  nome,
  nomeBusca: nome.toLowerCase(),
  tipo: 'simples',
  controlaEstoque: true,
  precoCentavos,
  categoriaId: null,
  colecaoId: null,
  disponivelEm: null,
  canais: ['pdv'],
  opcoes: [],
  variantes: [
    {
      id,
      atributos: {},
      sku: null,
      codigoBarras: null,
      precoCentavos: null,
      unidade: 'un',
      casasDecimais: 0,
      controlaLote: false,
      ativo: true,
    },
  ],
  componentes: [],
  ativo: true,
  miniatura: null,
  temFoto: false,
});

const usoAtual = (uso: Record<string, number>) => ({
  atualizadoEm: new Date(),
  ultimaOperacao: 'semente',
  schemaVersao: 2,
  lojas: 1,
  produtos: 0,
  depositos: 0,
  membros: 1,
  fotos: 0,
  ...uso,
});

beforeEach(async () => {
  await a.comRede();
  await limparEmulador();
});

describe('F11-T01 · recriar depois de excluir (AF-01, D-87)', () => {
  const REGRA = {
    eventoId: 'o1',
    eventoNome: 'Feira',
    origemId: 'o1',
    origemNome: 'Feira',
    nomeRegra: 'Regra - Feira',
    ativo: true,
    comissaoPadrao: null,
    descontoPadrao: null,
    precosPorCategoria: {},
    precosPorColecao: {},
    precosPorProduto: { p1: 9.9 },
  };

  it('excluir e recriar a regra de preço da mesma origem grava sobre a excluída', async () => {
    await a.semear(`${LOJA}/Origens/o1`, { ...metaV2(), nome: 'Feira' });
    const regras = a.sessao.repositorios.regras;
    expect(await regras.criar(REGRA)).toEqual({ ok: true, valor: { id: 'o1' } });
    await esperarAviso(regras.ouvirParaTelaV1, (l) => l.some((r) => r.id === 'o1'));
    expect(await regras.excluir('o1')).toEqual({ ok: true, valor: undefined });
    await esperarAviso(regras.ouvirParaTelaV1, (l) => !l.some((r) => r.id === 'o1'));

    const recriada = await regras.criar({ ...REGRA, nomeRegra: 'Feira 2', precosPorProduto: { p1: 8 } });
    expect(recriada).toEqual({ ok: true, valor: { id: 'o1' } });
    expect(await a.ler(`${LOJA}/RegrasPreco/o1`)).toMatchObject({
      versao: 3,
      nome: 'Feira 2',
      excluido: false,
      excluidoEm: null,
      precosPorProdutoCentavos: { p1: 800 },
    });
    expect(await a.ler(`${EMPRESA}/Auditoria/RegraPreco-o1-3`)).toMatchObject({ acao: 'restaurar' });
  });

  it('remover e reanexar a foto do produto restaura a foto e consome o limite de novo', async () => {
    await a.semear(`${EMPRESA}/Produtos/p1`, produtoV2('p1', 'Botton', 500));
    await a.semear(`${EMPRESA}/Uso/atual`, usoAtual({ produtos: 1 }));
    const produtos = a.sessao.repositorios.produtos;
    const formulario = (fotoUrl: string) => ({
      nome: 'Botton',
      preco: 5,
      precoCusto: 0,
      categoriaId: '',
      colecaoId: '',
      ativo: true,
      fotoUrl,
      estoque: 0,
    });
    const comFoto = (l: readonly Record<string, unknown>[]) => l.find((p) => p['id'] === 'p1')?.['temFoto'] === true;
    await esperarAviso(produtos.ouvirParaTelaV1, (l) => l.some((p) => p['id'] === 'p1'));

    expect(await produtos.atualizar('p1', formulario(WEBP_1X1))).toEqual({ ok: true, valor: undefined });
    await esperarAviso(produtos.ouvirParaTelaV1, comFoto);
    expect(await produtos.atualizar('p1', formulario(''))).toEqual({ ok: true, valor: undefined });
    await esperarAviso(produtos.ouvirParaTelaV1, (l) => !comFoto(l));
    expect(await a.ler(`${EMPRESA}/FotosProdutos/p1`)).toMatchObject({ excluido: true });

    expect(await produtos.atualizar('p1', formulario(WEBP_1X1))).toEqual({ ok: true, valor: undefined });
    expect(await a.ler(`${EMPRESA}/FotosProdutos/p1`)).toMatchObject({
      versao: 3,
      dataUrl: WEBP_1X1,
      excluido: false,
      excluidoEm: null,
    });
    expect(await a.ler(`${EMPRESA}/Uso/atual`)).toMatchObject({ fotos: 1 });
  });
});

describe('F11-T05 · sincronização incremental com as gravações do próprio aparelho (AF-06)', () => {
  type Origem = Readonly<Record<string, unknown>>;
  const nomes = (lista: readonly Origem[] = []) => lista.map((o) => String(o['nome'])).sort();

  /** Espera a lista da tela satisfazer a condição, com um prazo para o defeito falhar logo, e não no tempo do teste. */
  function esperarLista(b: Aparelho, condicao: (l: readonly Origem[]) => boolean, ms = 4000) {
    return new Promise<readonly Origem[]>((resolver, rejeitar) => {
      let ultima: readonly Origem[] = [];
      const parar = b.sessao.repositorios.origens.ouvirParaTelaV1(
        (l) => {
          ultima = l;
          if (!condicao(l)) return;
          clearTimeout(prazo);
          queueMicrotask(parar);
          resolver(l);
        },
        (erro) => rejeitar(erro instanceof Error ? erro : new Error(String(erro))),
      );
      const prazo = setTimeout(() => {
        parar();
        rejeitar(new Error(`A lista não mudou como esperado; a última foi ${JSON.stringify(nomes(ultima))}`));
      }, ms);
    });
  }

  it('sem rede, o que o aparelho cria, edita e exclui aparece na hora na carga quente', async () => {
    await a.semear(`${LOJA}/Origens/o1`, { ...metaV2(), nome: 'Feira', nomeBusca: 'feira', depositoId: null });
    await a.semear(`${LOJA}/Origens/o2`, { ...metaV2(), nome: 'Loja', nomeBusca: 'loja', depositoId: null });
    const b = criarAparelho();
    try {
      // A carga fria grava a marca da sincronização; a tela aberta depois disso é a carga quente.
      await esperarLista(b, (l) => l.length === 2);
      const origens = b.sessao.repositorios.origens;
      const tela: (readonly Origem[])[] = [];
      const parar = origens.ouvirParaTelaV1(
        (l) => tela.push(l),
        () => undefined,
      );
      await expect.poll(() => tela.at(-1)?.length ?? 0).toBe(2);

      await b.semRede();
      const naTela = () => nomes(tela.at(-1));
      const criacao = origens.criar('Bazar');
      await expect.poll(naTela, { timeout: 4000 }).toEqual(['Bazar', 'Feira', 'Loja']);
      const edicao = origens.atualizar('o1', 'Feira de Natal');
      await expect.poll(naTela, { timeout: 4000 }).toEqual(['Bazar', 'Feira de Natal', 'Loja']);
      const exclusao = origens.excluir('o2');
      await expect.poll(naTela, { timeout: 4000 }).toEqual(['Bazar', 'Feira de Natal']);

      await b.comRede();
      expect(await criacao).toMatchObject({ ok: true });
      expect(await edicao).toEqual({ ok: true, valor: undefined });
      expect(await exclusao).toEqual({ ok: true, valor: undefined });
      expect(await a.ler(`${LOJA}/Origens/o1`)).toMatchObject({ nome: 'Feira de Natal', versao: 2 });
      expect(await a.ler(`${LOJA}/Origens/o2`)).toMatchObject({ excluido: true, versao: 2 });
      parar();
    } finally {
      await b.encerrar();
    }
  });

  it('na carga quente, o que outro aparelho grava chega pelo delta à tela aberta', async () => {
    await a.semear(`${LOJA}/Origens/o1`, { ...metaV2(), nome: 'Feira', nomeBusca: 'feira', depositoId: null });
    const b = criarAparelho();
    const outro = criarAparelho();
    try {
      await esperarLista(b, (l) => l.length === 1);
      await esperarLista(outro, (l) => l.length === 1);
      const tela: (readonly Origem[])[] = [];
      const parar = b.sessao.repositorios.origens.ouvirParaTelaV1(
        (l) => tela.push(l),
        () => undefined,
      );
      await expect.poll(() => nomes(tela.at(-1))).toEqual(['Feira']);
      expect(await outro.sessao.repositorios.origens.criar('Bazar')).toMatchObject({ ok: true });
      expect(await outro.sessao.repositorios.origens.atualizar('o1', 'Feira 2')).toEqual({
        ok: true,
        valor: undefined,
      });
      await expect.poll(() => nomes(tela.at(-1)), { timeout: 4000 }).toEqual(['Bazar', 'Feira 2']);
      parar();
    } finally {
      await b.encerrar();
      await outro.encerrar();
    }
  });
});

describe('F11-T07.c · foto concorrente (AF-10)', () => {
  const formulario = (nome: string, fotoUrl: string) => ({
    nome,
    preco: 5,
    precoCusto: 0,
    categoriaId: '',
    colecaoId: '',
    ativo: true,
    fotoUrl,
    estoque: 0,
  });

  it('o formulário aberto antes de outro aparelho trocar a foto não grava por cima: conflito, e a foto fica', async () => {
    await a.semear(`${EMPRESA}/Produtos/p1`, produtoV2('p1', 'Botton', 500));
    await a.semear(`${EMPRESA}/Uso/atual`, usoAtual({ produtos: 1 }));
    const aparelhoA = criarAparelho();
    const aparelhoB = criarAparelho();
    try {
      const produtosA = aparelhoA.sessao.repositorios.produtos;
      const produtosB = aparelhoB.sessao.repositorios.produtos;
      // O formulário do aparelho A abre com o produto como estava: sem foto, na versão 1.
      const lista = await esperarAviso(produtosA.ouvirParaTelaV1, (l) => l.some((p) => p['id'] === 'p1'));
      const aberto = lista.find((p) => p['id'] === 'p1');
      if (!aberto) throw new Error('p1');
      await esperarAviso(produtosB.ouvirParaTelaV1, (l) => l.some((p) => p['id'] === 'p1'));

      // O aparelho B põe a foto; o cache do A recebe a troca.
      expect(await produtosB.atualizar('p1', formulario('Botton', WEBP_1X1))).toEqual({ ok: true, valor: undefined });
      await esperarAviso(produtosA.ouvirParaTelaV1, (l) => l.some((p) => p['id'] === 'p1' && p['temFoto'] === true));

      // O A salva só o nome, com o formulário de antes (sem foto).
      const salvo = await produtosA.atualizar('p1', formulario('Botton grande', ''), aberto);
      expect(salvo).toMatchObject({ ok: false, erro: { codigo: 'concorrencia.conflito' } });
      expect(await a.ler(`${EMPRESA}/Produtos/p1`)).toMatchObject({
        nome: 'Botton',
        versao: 2,
        temFoto: true,
        miniatura: WEBP_1X1,
      });
      expect(await a.ler(`${EMPRESA}/FotosProdutos/p1`)).toMatchObject({ dataUrl: WEBP_1X1, excluido: false });
      expect(await a.ler(`${EMPRESA}/Uso/atual`)).toMatchObject({ fotos: 1 });
    } finally {
      await aparelhoA.encerrar();
      await aparelhoB.encerrar();
    }
  });
});

/**
 * A fonte cujo n-ésimo lote enviado falha sem chegar ao servidor: a gravação para no meio, como quando a rede cai ou o
 * app fecha entre dois lotes.
 */
function falharNoLote(n: number) {
  let enviados = 0;
  return (fonte: FonteDeDados): FonteDeDados =>
    new Proxy(fonte, {
      get(alvo, prop, receptor) {
        if (prop !== 'abrirSessao') return Reflect.get(alvo, prop, receptor);
        return (contexto: Parameters<FonteDeDados['abrirSessao']>[0]) => {
          const sessao = alvo.abrirSessao(contexto);
          const uow = sessao.unidadeDeTrabalho;
          const unidadeDeTrabalho: UnidadeDeTrabalho = {
            lote: () =>
              new Proxy(uow.lote(), {
                get(lote, p, r) {
                  if (p !== 'enviar') return Reflect.get(lote, p, r);
                  return () => {
                    enviados += 1;
                    return enviados === n ? falha(erroApp('rede.indisponivel')) : lote.enviar();
                  };
                },
              }),
            emTransacao: (executar) => uow.emTransacao(executar),
          };
          return { ...sessao, unidadeDeTrabalho };
        };
      },
    });
}

describe('F11-T07.b · criação de empresa e de loja retomável (AF-09)', () => {
  const ENTRADA = {
    empresaId: 'nova-emp',
    nome: 'Nova Empresa',
    titularUid: 'u-titular',
    titularNome: 'Maria',
    nomeDaLoja: 'Matriz',
  };

  it('a empresa que parou no meio termina na nova tentativa, sem duplicar nem contar de novo', async () => {
    const admin = criarAparelho(undefined, { admin: true, envolverFonte: falharNoLote(3) });
    try {
      const criador = admin.app.admin.criadorDeEmpresa;
      expect((await criador.criarEmpresa(ENTRADA, 'interno', PLANO_INTERNO, 1)).ok).toBe(false);
      // Parou no 3º lote: a empresa e a loja existem; o titular e as configurações, não.
      expect(await admin.ler('Empresas/nova-emp')).toMatchObject({ titularUid: 'u-titular' });
      expect(await admin.ler('Empresas/nova-emp/Lojas/principal')).toMatchObject({ nome: 'Matriz' });
      expect(await admin.ler('Empresas/nova-emp/Membros/u-titular')).toBeNull();
      expect(await admin.ler('Empresas/nova-emp/Uso/atual')).toMatchObject({ lojas: 1, membros: 0, depositos: 0 });

      expect(await criador.criarEmpresa(ENTRADA, 'interno', PLANO_INTERNO, 1)).toEqual({
        ok: true,
        valor: { empresaId: 'nova-emp', lojaId: 'principal' },
      });
      expect(await admin.ler('Empresas/nova-emp')).toMatchObject({ versao: 1 });
      expect(await admin.ler('Empresas/nova-emp/Uso/atual')).toMatchObject({ lojas: 1, membros: 1, depositos: 1 });
      expect(await admin.ler('Empresas/nova-emp/Membros/u-titular')).toMatchObject({ papelEmpresa: 'titular' });
      for (const caminho of [
        'Configuracoes/alertas',
        'Depositos/principal',
        'Estoques/principal',
        'Lojas/principal/Configuracoes/estoque',
        'Lojas/principal/Configuracoes/formasPagamento',
        'Lojas/principal/Configuracoes/formasPagamento/Versoes/1',
        'Auditoria/Membro-u-titular-1',
      ]) {
        expect(await admin.ler(`Empresas/nova-emp/${caminho}`)).not.toBeNull();
      }

      // O mesmo id com outro titular não é a mesma criação: recusa, sem tocar na empresa.
      expect(
        await criador.criarEmpresa({ ...ENTRADA, titularUid: 'outra-conta' }, 'interno', PLANO_INTERNO, 1),
      ).toMatchObject({
        ok: false,
        erro: { codigo: 'dados.invalidos', detalhes: { motivo: 'empresaExistente' } },
      });
      expect(await admin.ler('Empresas/nova-emp')).toMatchObject({ titularUid: 'u-titular', versao: 1 });
    } finally {
      await admin.encerrar();
    }
  });

  it('a loja que parou no meio termina na nova tentativa com o mesmo id, sem contar de novo', async () => {
    const b = criarAparelho(undefined, { envolverFonte: falharNoLote(2) });
    try {
      const empresa = b.sessao.repositorios.empresa;
      const lojaId = empresa.novoIdDeLoja();
      expect((await empresa.criarLoja({ nome: 'Filial Sul', lojaId })).ok).toBe(false);
      // Parou no 2º lote: a loja existe e foi contada; as configurações dela, não.
      expect(await b.ler(`${EMPRESA}/Lojas/${lojaId}`)).toMatchObject({ nome: 'Filial Sul' });
      expect(await b.ler(`${EMPRESA}/Lojas/${lojaId}/Configuracoes/estoque`)).toBeNull();
      expect(await b.ler(`${EMPRESA}/Uso/atual`)).toMatchObject({ lojas: 2 });

      expect(await empresa.criarLoja({ nome: 'Filial Sul', lojaId })).toMatchObject({
        ok: true,
        valor: { id: lojaId, nome: 'Filial Sul', versao: 1 },
      });
      expect(await b.ler(`${EMPRESA}/Uso/atual`)).toMatchObject({ lojas: 2 });
      expect(await b.ler(EMPRESA)).toMatchObject({ situacaoLojas: { principal: 'ativa', [lojaId]: 'ativa' } });
      expect(await b.ler(`${EMPRESA}/Lojas/${lojaId}/Configuracoes/estoque`)).toMatchObject({ versao: 1 });
      expect(await b.ler(`${EMPRESA}/Lojas/${lojaId}/Configuracoes/formasPagamento`)).toMatchObject({ versao: 1 });
    } finally {
      await b.encerrar();
    }
  });
});
