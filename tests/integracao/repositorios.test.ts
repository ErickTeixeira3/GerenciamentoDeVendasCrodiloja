// Repositórios v2 no emulador, no layout `empresas` com `firestore.rules` v2 (F3-T06, F6-T02.f): cada repositório
// grava no caminho da empresa ou da loja, registra a `Auditoria` (`{Entidade}-{id}-{versao}`), grava `Versoes/{v}`
// nas entidades versionadas e atualiza `Uso/atual` nos cadastros contados.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { centavos } from '@plataforma/dominio/dinheiro';
import type { Result } from '@plataforma/dominio/erros';
import { configDePagamentosDasFormas } from '@modulos/pagamentos/publico/dominio';
import {
  APP_VERSAO,
  CONTA,
  EMPRESA,
  LOJA,
  criarAparelho,
  esperarAviso,
  limparEmulador,
  metaV2,
  problemasDeFormato,
  type Aparelho,
} from './suporte';
import { valoresDe } from '../suporte/contextoV2';
import { configDeTeste, dadosDaPromocao, dadosDaRegra, pct } from '../suporte/entidades';
import { REGISTROS } from '../suporte/registros';

let aparelho: Aparelho;
beforeAll(() => {
  aparelho = criarAparelho();
});
afterAll(() => aparelho.encerrar());
beforeEach(() => limparEmulador());

/** O listener tipado de cada repositório (F13-T01), no formato do `esperarAviso`. */
type Ouvir = (
  aoMudar: (lista: readonly { readonly id: string }[]) => void,
  aoFalhar: (erro: unknown) => void,
) => () => void;
const repos = () => aparelho.sessao.repositorios;
const idDe = (r: Result<{ readonly id: string }>) => {
  if (!r.ok) throw new Error(r.erro.codigo);
  return r.valor.id;
};

const CASOS: readonly {
  readonly nome: string;
  readonly entidade: string;
  readonly caminho: (id: string) => string;
  readonly audId: (id: string) => string;
  readonly versionada: boolean;
  readonly criar: () => Promise<Result<{ readonly id: string }>>;
  readonly ouvir: Ouvir;
}[] = [
  {
    nome: 'categorias',
    entidade: 'Categoria',
    caminho: (id) => `${EMPRESA}/Categorias/${id}`,
    audId: (id) => `Categoria-${id}-1`,
    versionada: false,
    criar: () => repos().categorias.criar('Bottons'),
    ouvir: (m, f) => valoresDe(repos().categorias.ouvir)(m, f),
  },
  {
    nome: 'coleções',
    entidade: 'Colecao',
    caminho: (id) => `${EMPRESA}/Colecoes/${id}`,
    audId: (id) => `Colecao-${id}-1`,
    versionada: false,
    criar: () => repos().colecoes.criar('Anime'),
    ouvir: (m, f) => valoresDe(repos().colecoes.ouvir)(m, f),
  },
  {
    nome: 'produtos',
    entidade: 'Produto',
    caminho: (id) => `${EMPRESA}/Produtos/${id}`,
    audId: (id) => `Produto-${id}-1`,
    versionada: true,
    criar: () => repos().produtos.criar({ nome: 'Botton', precoCentavos: centavos(500) }),
    ouvir: (m, f) => valoresDe(repos().produtos.ouvir)(m, f),
  },
  {
    nome: 'depósitos',
    entidade: 'Deposito',
    caminho: (id) => `${EMPRESA}/Depositos/${id}`,
    audId: (id) => `Deposito-${id}-1`,
    versionada: false,
    criar: () => repos().depositos.criar({ nome: 'Loja' }),
    ouvir: (m, f) => valoresDe(repos().depositos.ouvir)(m, f),
  },
  {
    nome: 'origens',
    entidade: 'Origem',
    caminho: (id) => `${LOJA}/Origens/${id}`,
    audId: (id) => `Origem-${id}-1`,
    versionada: false,
    criar: () => repos().origens.criar('Feira', null),
    ouvir: (m, f) => valoresDe(repos().origens.ouvir)(m, f),
  },
  {
    nome: 'regras de preço',
    entidade: 'RegraPreco',
    caminho: (id) => `${LOJA}/RegrasPreco/${id}`,
    audId: (id) => `RegraPreco-${id}-1`,
    versionada: true,
    // F13-T04: as entidades que as telas gravam (antes, o formato de tela v1, em que a comissão sem tipo ficava nula).
    criar: () => repos().regras.criar(dadosDaRegra('o1', { nome: 'Regra - Feira' })),
    ouvir: (m, f) => valoresDe(repos().regras.ouvir)(m, f),
  },
  {
    nome: 'promoções',
    entidade: 'Promocao',
    caminho: (id) => `${EMPRESA}/Promocoes/${id}`,
    audId: (id) => `Promocao-${id}-1`,
    versionada: true,
    // Antes, o `alvoId` (sem o "s") não era lido: a promoção ia sem alvos.
    criar: () => repos().promocoes.criar(dadosDaPromocao({ alvoIds: [], desconto: pct(10) })),
    ouvir: (m, f) => valoresDe(repos().promocoes.ouvir)(m, f),
  },
];

describe('repositórios v2 no layout empresas (emulador)', () => {
  it.each(CASOS)(
    '$nome: grava no caminho v2, a tela recebe, e grava Auditoria (+ Versoes quando versionada)',
    async (caso) => {
      if (caso.entidade === 'RegraPreco') {
        await aparelho.semear(`${LOJA}/Origens/o1`, {
          nome: 'Feira',
          nomeBusca: 'feira',
          depositoId: null,
          criadoEm: new Date(),
          criadoPorUid: 'semente',
          atualizadoEm: new Date(),
          atualizadoPorUid: 'semente',
          versao: 1,
          schemaVersao: 2,
          excluido: false,
          excluidoEm: null,
          excluidoPorUid: null,
        });
      }
      const id = idDe(await caso.criar());
      const gravado = await aparelho.ler(caso.caminho(id));
      expect(gravado).toMatchObject({ excluido: false, criadoPorUid: CONTA.uid, versao: 1, schemaVersao: 2 });

      const auditoria = await aparelho.ler(`${EMPRESA}/Auditoria/${caso.audId(id)}`);
      expect(auditoria).toMatchObject({
        entidade: caso.entidade,
        entidadeId: id,
        versao: 1,
        uid: CONTA.uid,
        appVersao: APP_VERSAO,
        origem: 'app',
      });
      const versao1 = caso.versionada ? await aparelho.ler(`${caso.caminho(id)}/Versoes/1`) : { versao: 1 };
      expect(versao1).toMatchObject({ versao: 1 });

      const lista = await esperarAviso(caso.ouvir, (l) => l.some((d) => d.id === id));
      expect(lista.map((d) => d.id)).toContain(id);
    },
  );

  it('editar, excluir (lógico) e restaurar atualizam versao, Auditoria e Uso/atual (D-87: restaurar consome de novo)', async () => {
    const id = idDe(await repos().depositos.criar({ nome: 'Loja' }));
    expect(await aparelho.ler(`${EMPRESA}/Estoques/${id}`)).toMatchObject({
      lojaIds: ['principal'],
      ultimaOperacao: `Deposito-${id}-1`,
    });
    expect(await aparelho.ler(`${EMPRESA}/Uso/atual`)).toMatchObject({ depositos: 1 });

    expect((await repos().depositos.atualizar(id, { nome: 'Loja 2' })).ok).toBe(true);
    expect((await repos().depositos.excluir(id)).ok).toBe(true);
    expect(await aparelho.ler(`${EMPRESA}/Depositos/${id}`)).toMatchObject({
      nome: 'Loja 2',
      excluido: true,
      versao: 3,
    });
    expect(await aparelho.ler(`${EMPRESA}/Uso/atual`)).toMatchObject({ depositos: 0 });
    expect(await aparelho.ler(`${EMPRESA}/Auditoria/Deposito-${id}-3`)).toMatchObject({ acao: 'excluir', versao: 3 });

    // Antes da F11-T01 (R-0185), as regras recusavam a restauração. Pela D-87, ela vale e soma o uso de novo.
    expect((await repos().depositos.restaurar(id)).ok).toBe(true);
    expect(await aparelho.ler(`${EMPRESA}/Depositos/${id}`)).toMatchObject({ excluido: false, versao: 4 });
    expect(await aparelho.ler(`${EMPRESA}/Uso/atual`)).toMatchObject({ depositos: 1 });
    expect(await aparelho.ler(`${EMPRESA}/Auditoria/Deposito-${id}-4`)).toMatchObject({ acao: 'restaurar', versao: 4 });
  });

  it('excluir depósito com saldo zera Estoques no emulador sob regras v2 (decisão 2a)', async () => {
    const d1 = idDe(await repos().depositos.criar({ nome: 'Loja' }));
    expect(
      (await aparelho.sessao.casosDeUso.estoque.definir({ produtoId: 'p1', novo: 4, depositoId: d1, estoqueNaTela: 0 }))
        .ok,
    ).toBe(true);
    expect((await repos().depositos.excluir(d1)).ok).toBe(true);
    expect(await aparelho.ler(`${EMPRESA}/Depositos/${d1}`)).toMatchObject({ excluido: true });
    expect(await aparelho.ler(`${EMPRESA}/Estoques/${d1}`)).toMatchObject({ porVariante: { p1: 0 } });
  });

  it('criar e excluir produto com foto atualizam FotosProdutos e Uso/atual no emulador sob regras v2 (decisão 2b)', async () => {
    const wep = 'data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA=';
    const pId = idDe(await repos().produtos.criar({ nome: 'Botton', precoCentavos: centavos(500), fotoUrl: wep }));
    expect(await aparelho.ler(`${EMPRESA}/FotosProdutos/${pId}`)).toMatchObject({ excluido: false, versao: 1 });
    expect(await aparelho.ler(`${EMPRESA}/Uso/atual`)).toMatchObject({ produtos: 1, fotos: 1 });

    expect((await repos().produtos.excluir(pId)).ok).toBe(true);
    expect(await aparelho.ler(`${EMPRESA}/Produtos/${pId}`)).toMatchObject({ excluido: true, versao: 2 });
    expect(await aparelho.ler(`${EMPRESA}/FotosProdutos/${pId}`)).toMatchObject({ excluido: true, versao: 2 });
    expect(await aparelho.ler(`${EMPRESA}/Uso/atual`)).toMatchObject({ produtos: 0, fotos: 0 });
  });

  it('a atualização de um documento que não existe vem como documento.inexistente', async () => {
    const r = await repos().depositos.atualizar('nao-existe', { nome: 'x' });
    expect(r.ok ? null : r.erro.codigo).toBe('documento.inexistente');
  });

  it('formas de pagamento: um documento só, em Configuracoes/formasPagamento, com Versoes e Auditoria', async () => {
    const config = configDeTeste({ pix: { desconto: { ativo: true, ajuste: pct(5) } } });
    expect((await repos().formas.salvar(config)).ok).toBe(true);
    const gravadas = await esperarAviso(valoresDe(repos().formas.ouvir), (c) => {
      const desconto = c?.['pix']?.desconto.ajuste;
      return desconto?.modo === 'percentual' && desconto.bp === 500;
    });
    // F13-T05: a configuração da venda sai das formas gravadas, sem o formato de tela v1.
    expect(configDePagamentosDasFormas(gravadas, REGISTROS.formasDePagamento)).toEqual(config);
    expect(await aparelho.ler(`${LOJA}/Configuracoes/formasPagamento/Versoes/1`)).toMatchObject({ versao: 1 });
    expect(await aparelho.ler(`${EMPRESA}/Auditoria/FormasPagamento-principal-1`)).toMatchObject({
      lojaId: 'principal',
    });
  });
});

describe('Sistema/app pelo leitor global (F4-T03.d, D-44; desde a F4-T06.a, antes da escolha da loja)', () => {
  it('sem o documento, null; depois de gravado, a versão mínima', async () => {
    const sistema = aparelho.app.sistema;
    await expect(esperarAviso(sistema.ouvir, (c) => c === null)).resolves.toBeNull();
    // No formato v2 do documento, com os metadados (F14-T01: a leitura conferida acusa o documento sem eles).
    await aparelho.semear('Sistema/app', {
      ...metaV2(),
      versaoMinimaApp: '1.2.3',
      manutencao: { ativa: false, mensagem: '' },
    });
    await expect(esperarAviso(sistema.ouvir, (c) => c !== null)).resolves.toEqual({ versaoMinimaApp: '1.2.3' });
  });

  it('o documento fora do formato que vem do servidor é acusado uma vez, e a tela o recebe como antes (F14-T01, D-18)', async () => {
    const sistema = aparelho.app.sistema;
    // Uma versão que só o servidor tem: o que o cache do aparelho guarda do caso anterior não é julgado.
    await aparelho.semear('Sistema/app', { versaoMinimaApp: '9.9.9', manutencao: { ativa: false, mensagem: '' } });
    await expect(esperarAviso(sistema.ouvir, (c) => c?.versaoMinimaApp === '9.9.9')).resolves.toEqual({
      versaoMinimaApp: '9.9.9',
    });
    expect(problemasDeFormato.splice(0)).toEqual([
      expect.stringMatching(/^Documento fora do formato em global\/Sistema: schemaVersao ausente ou inválida /),
    ]);
  });
});
