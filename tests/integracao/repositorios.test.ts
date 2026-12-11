// Repositórios no emulador, no layout `raiz` (F3-T06; aceite da F3-T08): cada repositório grava no nome de coleção
// de hoje, a tela recebe pelo listener, e editar, excluir (lógico) e restaurar mantêm o histórico com a versão do app.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Result } from '@plataforma/dominio/erros';
import type { AoFalhar } from '@plataforma/infra/leitura';
import type { AoMudarTelaV1, ObjetoDaTelaV1 } from '@plataforma/infra/telaV1';
import { APP_VERSAO, CONTA, criarAparelho, esperarAviso, limparEmulador, type Aparelho } from './suporte';

let aparelho: Aparelho;
beforeAll(() => {
  aparelho = criarAparelho();
});
afterAll(() => aparelho.encerrar());
beforeEach(() => limparEmulador());

type Ouvir = (aoMudar: AoMudarTelaV1, aoFalhar: AoFalhar) => () => void;
const repos = () => aparelho.sessao.repositorios;
const idDe = (r: Result<{ readonly id: string }>) => {
  if (!r.ok) throw new Error(r.erro.codigo);
  return r.valor.id;
};
const historico = (d: Record<string, unknown> | null) => (d?.['historicoLogs'] ?? []) as Record<string, unknown>[];

const CASOS: readonly {
  readonly nome: string;
  readonly colecao: string;
  readonly criar: () => Promise<Result<{ readonly id: string }>>;
  readonly ouvir: Ouvir;
}[] = [
  {
    nome: 'categorias',
    colecao: 'Categorias',
    criar: () => repos().categorias.criar('Bottons'),
    ouvir: (m, f) => repos().categorias.ouvirParaTelaV1(m, f),
  },
  {
    nome: 'coleções',
    colecao: 'Colecoes',
    criar: () => repos().colecoes.criar('Anime'),
    ouvir: (m, f) => repos().colecoes.ouvirParaTelaV1(m, f),
  },
  {
    nome: 'produtos',
    colecao: 'Produtos',
    criar: () => repos().produtos.criar({ nome: 'Botton', preco: 5, estoque: 3 }),
    ouvir: (m, f) => repos().produtos.ouvirParaTelaV1(m, f),
  },
  {
    nome: 'depósitos',
    colecao: 'Depositos',
    criar: () => repos().depositos.criar('Loja'),
    ouvir: (m, f) => repos().depositos.ouvirParaTelaV1(m, f),
  },
  {
    nome: 'origens',
    colecao: 'Eventos',
    criar: () => repos().origens.criar('Feira', null),
    ouvir: (m, f) => repos().origens.ouvirParaTelaV1(m, f),
  },
  {
    nome: 'regras de preço',
    colecao: 'RegrasPreco',
    criar: () => repos().regras.criar({ origemId: 'o1', origemNome: 'Feira', comissaoPadrao: 10 }),
    ouvir: (m, f) => repos().regras.ouvirParaTelaV1(m, f),
  },
  {
    nome: 'promoções',
    colecao: 'Promocoes',
    criar: () =>
      repos().promocoes.criar({
        nome: 'Leve 3',
        tipoAlvo: 'categoria',
        alvoId: 'c1',
        quantidadeMinima: 3,
        valorDesconto: 10,
        tipoDesconto: 'percentual',
      }),
    ouvir: (m, f) => repos().promocoes.ouvirParaTelaV1(m, f),
  },
];

describe('repositórios no layout raiz (emulador)', () => {
  it.each(CASOS)('$nome: grava em $colecao, a tela recebe, e o histórico vai com a conta e a versão', async (caso) => {
    const id = idDe(await caso.criar());
    const gravado = await aparelho.ler(`${caso.colecao}/${id}`);
    expect(gravado).toMatchObject({ excluido: false, criadoPor: CONTA.email, criadoPorUid: CONTA.uid });
    expect(historico(gravado)[0]).toMatchObject({ acao: 'CRIACAO', uid: CONTA.uid, appVersao: APP_VERSAO });

    const lista = await esperarAviso<ObjetoDaTelaV1[]>(caso.ouvir, (l) => l.some((d) => d.id === id));
    expect(lista.map((d) => d.id)).toContain(id);
  });

  it('editar, excluir (lógico) e restaurar pelo repositório base', async () => {
    const id = idDe(await repos().depositos.criar('Loja'));
    const base = repos().depositos.base;
    expect((await repos().depositos.atualizar(id, { nome: 'Loja 2' })).ok).toBe(true);
    expect((await repos().depositos.excluir(id)).ok).toBe(true);
    expect(await aparelho.ler(`Depositos/${id}`)).toMatchObject({ nome: 'Loja 2', excluido: true });
    expect((await base.restaurar(id, { acao: 'RESTAURACAO', detalhes: 'x' })).ok).toBe(true);
    const doc = await aparelho.ler(`Depositos/${id}`);
    expect(doc).toMatchObject({ excluido: false, restauradoPor: CONTA.email });
    expect(historico(doc).map((e) => e['acao'])).toEqual(['CRIACAO', 'EDICAO', 'EXCLUSAO', 'RESTAURACAO']);
  });

  it('a atualização de um documento que não existe vem como documento.inexistente', async () => {
    const r = await repos().depositos.atualizar('nao-existe', { nome: 'x' });
    expect(r.ok ? null : r.erro.codigo).toBe('documento.inexistente');
  });

  it('formas de pagamento: um documento só, em Configuracoes', async () => {
    expect((await repos().formas.salvar({ pix: { tipo: 'pct', valor: 5 } })).ok).toBe(true);
    const config = await esperarAviso<Record<string, unknown>>(
      (aoMudar, aoFalhar) => repos().formas.ouvirParaTelaV1(aoMudar, aoFalhar),
      (c) => c['pix'] !== undefined,
    );
    expect(config['pix']).toMatchObject({ tipo: 'pct', valor: 5 });
  });
});

describe('Sistema/app pelo leitor global (F4-T03.d, D-44; desde a F4-T06.a, antes da escolha da loja)', () => {
  it('sem o documento, null; depois de gravado, a versão mínima', async () => {
    const sistema = aparelho.app.sistema;
    await expect(esperarAviso(sistema.ouvir, (c) => c === null)).resolves.toBeNull();
    await aparelho.semear('Sistema/app', { versaoMinimaApp: '1.2.3' });
    await expect(esperarAviso(sistema.ouvir, (c) => c !== null)).resolves.toEqual({ versaoMinimaApp: '1.2.3' });
  });
});
