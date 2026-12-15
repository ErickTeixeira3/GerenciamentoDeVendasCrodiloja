// M8 (F1-T08, R-0033), desde a F4-T01.c (R-0075) nas stores da sessão (atualizado para v2 na F6-T02.f):
// um erro de listener avisa o shell uma vez e não apaga os dados já entregues; o fallback de Vendas é cancelado junto
// com o listener principal. O Firestore é simulado.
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
  query: (alvo: unknown) => ({ consulta: alvo }),
  where: () => ({}),
  orderBy: () => ({}),
  getDocs: async () => ({ docs: [] }),
  getDoc: async () => ({ exists: () => false, data: () => ({}) }),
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
const sessao = composicaoDoApp().abrirSessao(CONTA, CONTEXTO_CRODILOJA);

const COLECOES = [
  ['categorias', 'Categorias', 'Empresas/crodiloja/Categorias'],
  ['colecoes', 'Coleções', 'Empresas/crodiloja/Colecoes'],
  ['origens', 'Origens', 'Empresas/crodiloja/Lojas/principal/Origens'],
  ['depositos', 'Depósitos', 'Empresas/crodiloja/Depositos'],
  ['produtos', 'Produtos', 'Empresas/crodiloja/Produtos'],
  ['vendas', 'Vendas', 'Empresas/crodiloja/Lojas/principal/Vendas'],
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
beforeEach(() => {
  desligar();
  escutas.length = 0;
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

describe('listeners com erro (M8)', () => {
  it('abre listeners para todas as coleções declaradas', () => {
    desligar = sessao.ligarColecoes(vi.fn());
    for (const [, , caminho] of COLECOES) expect(indiceDe(caminho)).toBeGreaterThanOrEqual(0);
    expect(escutas.every((e) => typeof e.aoFalhar === 'function')).toBe(true);
  });

  it.each(COLECOES)(
    '%s: avisa o erro uma vez, com o rótulo "%s", e não troca o valor por vazio',
    (nome, rotulo, caminho) => {
      const avisar = vi.fn<(rotulo: string, erro: unknown) => void>();
      desligar = sessao.ligarColecoes(avisar);
      const store = sessao.colecoes[nome];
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

  it('vendas: a escuta de reserva entrega as vendas e é cancelada junto com a principal', () => {
    desligar = sessao.ligarColecoes(vi.fn());
    const i = indiceDe('Empresas/crodiloja/Lojas/principal/Vendas');
    const total = escutas.length;
    escutas[i]?.aoFalhar?.(erro);
    expect(escutas).toHaveLength(total + 1);
    const reserva = escutas[total];
    expect(reserva?.alvo).toEqual({ colecao: 'Empresas/crodiloja/Lojas/principal/Vendas' });

    reserva?.aoMudar({
      docs: [
        {
          id: 'v1',
          data: () => ({
            status: 'ativa',
            totalCentavos: 1000,
            subtotalCentavos: 1000,
            descontoCentavos: 0,
            itens: [],
            ajustes: [],
            pagamentos: [{ forma: 'pix', valorCentavos: 1000, parcelas: 1, transacao: null }],
          }),
        },
      ],
    });
    expect(sessao.colecoes.vendas.getState().valor).toMatchObject([{ id: 'v1', valorTotal: 10 }]);

    desligar();
    desligar = () => {};
    expect(escutas[i]?.cancelar).toHaveBeenCalledTimes(1);
    expect(reserva?.cancelar).toHaveBeenCalledTimes(1);
    expect(escutas.every((e) => vi.mocked(e.cancelar).mock.calls.length === 1)).toBe(true);
  });
});
