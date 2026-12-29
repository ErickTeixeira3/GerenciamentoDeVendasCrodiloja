// M8 (F1-T08, R-0033), desde a F4-T01.c (R-0075) nas stores da sessão (atualizado para v2 na F6-T02.f):
// um erro de listener avisa o shell uma vez e não apaga os dados já entregues; o fallback de Vendas é cancelado junto
// com o listener principal. Desde a F13-T01 (D-97), as stores guardam as entidades, e as telas calculam delas o que
// mostram: um listener por coleção, inclusive os saldos (que vinham no dos produtos). Desde a F13-T06, sem as listas
// no formato da tela, que saíram com o histórico. Desde a F14-T04.b (AF-30), o listener dos saldos só abre enquanto
// alguém assina a store deles. O Firestore é simulado.
import { beforeEach, describe, expect, it, vi } from 'vitest';

type AoMudar = (snapshot: unknown) => void;
type AoFalhar = (erro: Error) => void;
type Escuta = {
  caminho: string;
  alvo: unknown;
  aoMudar: AoMudar;
  aoFalhar: AoFalhar | undefined;
  cancelar: () => void;
};

const escutas: Escuta[] = [];

const CONTA = { uid: 'u-teste', email: null };
vi.mock('../plataforma/infra/firebase/cliente', () => ({ auth: { currentUser: CONTA } }));
vi.mock('../plataforma/infra/firebase/clienteFirestore', () => ({ criarFirestore: () => ({}) }));
vi.mock('firebase/firestore', async (original) => ({
  ...(await original<typeof import('firebase/firestore')>()),
  collection: (_db: unknown, nome: string) => ({ colecao: nome }),
  collectionGroup: (_db: unknown, nome: string) => ({ grupo: nome }),
  doc: (_db: unknown, nome: string, id?: string) => ({ documento: id ? `${nome}/${id}` : nome }),
  documentId: () => '__name__',
  query: (alvo: unknown) => ({ consulta: alvo }),
  where: () => ({}),
  orderBy: () => ({}),
  startAfter: () => ({}),
  getCountFromServer: async () => ({ data: () => ({ count: 0 }) }),
  getDocs: async () => ({ docs: [] }),
  getDocsFromCache: async () => ({ docs: [], size: 0 }),
  getDoc: async () => ({ exists: () => false, data: () => ({}) }),
  getDocFromCache: async () => ({ exists: () => false, data: () => ({}) }),
  onSnapshot: (
    alvo: { colecao?: string; documento?: string; consulta?: { colecao?: string } },
    aoMudar: AoMudar,
    aoFalhar?: AoFalhar,
  ) => {
    const cancelar = vi.fn<() => void>();
    const caminho = alvo.colecao ?? alvo.consulta?.colecao ?? alvo.documento ?? '';
    escutas.push({ caminho, alvo, aoMudar, aoFalhar, cancelar });
    return cancelar;
  },
}));

const { composicaoDoApp } = await import('./composicao.firebase');
const { CONTEXTO_CRODILOJA } = await import('../plataforma/infra/fonteDeDados');
const { produtosEmOrdem } = await import('@modulos/catalogo/publico/ui/telas');
const sessao = composicaoDoApp().abrirSessao(CONTA, CONTEXTO_CRODILOJA);

const COLECOES = [
  ['categorias', 'Categorias', 'Empresas/crodiloja/Categorias'],
  ['colecoes', 'Coleções', 'Empresas/crodiloja/Colecoes'],
  ['origens', 'Origens', 'Empresas/crodiloja/Lojas/principal/Origens'],
  ['depositos', 'Depósitos', 'Empresas/crodiloja/Depositos'],
  ['produtos', 'Produtos', 'Empresas/crodiloja/Produtos'],
  // Os saldos vinham no listener dos produtos: o aviso na tela continua o dos produtos.
  ['saldos', 'Produtos', 'Empresas/crodiloja/Estoques'],
  ['regras', 'Regras de Preço', 'Empresas/crodiloja/Lojas/principal/RegrasPreco'],
  ['promocoes', 'Promoções', 'Empresas/crodiloja/Promocoes'],
  ['formas', 'Formas de Pagamento', 'Empresas/crodiloja/Lojas/principal/Configuracoes/formasPagamento'],
] as const;

const erro = Object.assign(new Error('Missing or insufficient permissions.'), { code: 'permission-denied' });

function indiceDe(caminho: string) {
  return escutas.findIndex((e) => e.caminho === caminho);
}

function falhar(caminho: string) {
  const i = indiceDe(caminho);
  const antes = escutas.length;
  escutas[i]?.aoFalhar?.(erro);
  for (const reserva of escutas.slice(antes)) reserva.aoFalhar?.(erro);
}

let desligar = () => {};
// As assinaturas dos saldos de cada caso, desfeitas antes do próximo: a sessão é a mesma em todos (F14-T04.b).
const assinaturas: (() => void)[] = [];
const assinarSaldos = () => assinaturas.push(sessao.colecoes.saldos.subscribe(() => undefined));
beforeEach(() => {
  assinaturas.splice(0).forEach((sair) => sair());
  desligar();
  escutas.length = 0;
  sessao.armazenamento.remover('sync', 'empresa_Categorias');
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

describe('listeners com erro (M8)', () => {
  it('abre os listeners das coleções da sessão; o dos saldos, só com quem os assine (F14-T04.b)', async () => {
    desligar = sessao.ligarColecoes(vi.fn());
    const ligadas = COLECOES.filter(([, , caminho]) => indiceDe(caminho) >= 0).map(([nome]) => nome);
    expect(ligadas).toEqual(COLECOES.map(([nome]) => nome).filter((nome) => nome !== 'saldos'));
    const sair = sessao.colecoes.saldos.subscribe(() => undefined);
    const estoques = escutas[indiceDe('Empresas/crodiloja/Estoques')];
    expect(estoques).toBeDefined();
    expect(escutas.every((e) => typeof e.aoFalhar === 'function')).toBe(true);
    sair();
    await new Promise((fim) => setTimeout(fim, 0));
    expect(estoques?.cancelar).toHaveBeenCalledTimes(1);
  });

  it.each(COLECOES)(
    '%s: avisa o erro uma vez, com o rótulo "%s", e não troca o valor por vazio',
    (nome, rotulo, caminho) => {
      const avisar = vi.fn<(rotulo: string, erro: unknown) => void>();
      desligar = sessao.ligarColecoes(avisar);
      const store = sessao.colecoes[nome];
      // Os saldos só têm listener com quem os assine (F14-T04.b).
      if (nome === 'saldos') assinarSaldos();
      const antes = store.getState().valor;

      falhar(caminho);

      expect(avisar).toHaveBeenCalledTimes(1);
      expect(avisar).toHaveBeenCalledWith(rotulo, erro);
      expect(store.getState()).toMatchObject({ carregada: false, valor: antes, erro: { causa: erro } });
    },
  );

  it('depois do erro, os dados já entregues continuam na store', () => {
    desligar = sessao.ligarColecoes(vi.fn());
    escutas[indiceDe('Empresas/crodiloja/Categorias')]?.aoMudar({
      docs: [{ id: 'c1', data: () => ({ nome: 'Anéis' }) }],
    });
    expect(sessao.colecoes.categorias.getState()).toMatchObject({ carregada: true, valor: [{ id: 'c1' }] });
    falhar('Empresas/crodiloja/Categorias');
    expect(sessao.colecoes.categorias.getState()).toMatchObject({ carregada: true, valor: [{ id: 'c1' }] });
    expect(sessao.colecoes.categorias.getState().erro).not.toBeNull();
  });

  it('um listener só por caminho (F13-T01, AF-30): as listas que juntam coleções não abrem outro', () => {
    desligar = sessao.ligarColecoes(vi.fn());
    // Duas telas com os saldos: um listener só (F14-T04.b).
    assinarSaldos();
    assinarSaldos();
    const caminhos = escutas.map((e) => e.caminho);
    expect(caminhos.length).toBeGreaterThan(0);
    expect(new Set(caminhos).size).toBe(caminhos.length);
    expect(caminhos.filter((c) => c === 'Empresas/crodiloja/Lojas/principal/Origens')).toHaveLength(1);
    expect(caminhos.filter((c) => c === 'Empresas/crodiloja/Estoques')).toHaveLength(1);
  });

  it('os produtos da tela juntam as coleções da sessão: o estoque nos produtos (F13-T01; F13-T06, pelas entidades)', () => {
    desligar = sessao.ligarColecoes(vi.fn());
    const { produtos, saldos } = sessao.colecoes;
    assinarSaldos();
    escutas[indiceDe('Empresas/crodiloja/Produtos')]?.aoMudar({
      docs: [{ id: 'p1', data: () => ({ nome: 'Botton', precoCentavos: 500 }) }],
    });
    expect(produtos.getState().carregada && saldos.getState().carregada).toBe(false);
    escutas[indiceDe('Empresas/crodiloja/Estoques')]?.aoMudar({
      docs: [{ id: 'd1', data: () => ({ lojaIds: ['principal'], porVariante: { p1: 3 } }) }],
    });
    expect(saldos.getState().valor).toEqual({ d1: { p1: 3 } });
    expect(produtos.getState().carregada && saldos.getState().carregada).toBe(true);
    expect(produtosEmOrdem(produtos.getState().valor, saldos.getState().valor)).toMatchObject([
      { id: 'p1', nome: 'Botton', precoCentavos: 500, estoque: 3, estoquePorDeposito: { d1: 3 } },
    ]);
  });

  it('não abre listener irrestrito para Vendas no arranque (F9-T02)', () => {
    desligar = sessao.ligarColecoes(vi.fn());
    expect(indiceDe('Empresas/crodiloja/Lojas/principal/Vendas')).toBe(-1);
  });
});
