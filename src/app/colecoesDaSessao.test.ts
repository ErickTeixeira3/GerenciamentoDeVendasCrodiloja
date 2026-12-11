// M8 (F1-T08, R-0033), desde a F4-T01.c (R-0075) nas stores da sessão: um erro de listener avisa o shell uma vez e
// não apaga os dados já entregues; o fallback de Vendas é cancelado junto com o listener principal. O Firestore é
// simulado: só o `onSnapshot` importa aqui. (Antes, `src/services/firestoreService.test.ts`, com os `subscribe*`.)
import { beforeEach, describe, expect, it, vi } from 'vitest';

type AoMudar = (snapshot: unknown) => void;
type AoFalhar = (erro: Error) => void;
type Escuta = { alvo: unknown; aoMudar: AoMudar; aoFalhar: AoFalhar | undefined; cancelar: () => void };

const escutas: Escuta[] = [];

const CONTA = { uid: 'u-teste', email: null };
vi.mock('../plataforma/infra/firebase/cliente', () => ({ auth: { currentUser: CONTA } }));
vi.mock('../plataforma/infra/firebase/clienteFirestore', () => ({ criarFirestore: () => ({}) }));
vi.mock('firebase/firestore', async (original) => ({
  ...(await original<typeof import('firebase/firestore')>()),
  collection: (_db: unknown, nome: string) => ({ colecao: nome }),
  doc: (_db: unknown, nome: string, id: string) => ({ documento: `${nome}/${id}` }),
  query: (alvo: unknown) => ({ consulta: alvo }),
  orderBy: () => ({}),
  onSnapshot: (alvo: unknown, aoMudar: AoMudar, aoFalhar?: AoFalhar) => {
    const cancelar = vi.fn<() => void>();
    escutas.push({ alvo, aoMudar, aoFalhar, cancelar });
    return cancelar;
  },
}));

const { composicaoDoApp } = await import('./composicao.firebase');
const { CONTEXTO_DA_RAIZ } = await import('../plataforma/infra/fonteDeDados');
const aberta = await composicaoDoApp().entrarNaLoja(CONTA, CONTEXTO_DA_RAIZ);
if (!aberta.ok) throw aberta.erro;
const sessao = aberta.valor;

/** A ordem em que `ligarColecoes` abre os listeners, com o rótulo do aviso na tela. */
const COLECOES = [
  ['categorias', 'Categorias'],
  ['colecoes', 'Coleções'],
  ['origens', 'Origens'],
  ['depositos', 'Depósitos'],
  ['produtos', 'Produtos'],
  ['vendas', 'Vendas'],
  ['regras', 'Regras de Preço'],
  ['promocoes', 'Promoções'],
  ['formas', 'Formas de Pagamento'],
] as const;

const erro = Object.assign(new Error('Missing or insufficient permissions.'), { code: 'permission-denied' });

/** Falha a escuta `i` e, se ela abrir uma escuta de reserva (Vendas), falha a reserva também. */
function falhar(i: number) {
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
  it('um listener por coleção', () => {
    desligar = sessao.ligarColecoes(vi.fn());
    expect(escutas).toHaveLength(COLECOES.length);
    expect(escutas.every((e) => typeof e.aoFalhar === 'function')).toBe(true);
  });

  it.each(COLECOES.map((c, i) => [...c, i] as const))(
    '%s: avisa o erro uma vez, com o rótulo "%s", e não troca o valor por vazio',
    (nome, rotulo, i) => {
      const avisar = vi.fn<(rotulo: string, erro: unknown) => void>();
      desligar = sessao.ligarColecoes(avisar);
      const store = sessao.colecoes[nome];
      const antes = store.getState().valor;

      falhar(i);

      expect(avisar).toHaveBeenCalledTimes(1);
      expect(avisar).toHaveBeenCalledWith(rotulo, erro);
      expect(store.getState()).toMatchObject({ carregada: false, valor: antes, erro: { causa: erro } });
    },
  );

  it('depois do erro, os dados já entregues continuam na store', () => {
    desligar = sessao.ligarColecoes(vi.fn());
    escutas[0]?.aoMudar({ docs: [{ id: 'c1', data: () => ({ nome: 'Anéis' }) }] });
    expect(sessao.colecoes.categorias.getState()).toMatchObject({ carregada: true, valor: [{ id: 'c1' }] });
    falhar(0);
    expect(sessao.colecoes.categorias.getState()).toMatchObject({ carregada: true, valor: [{ id: 'c1' }] });
    expect(sessao.colecoes.categorias.getState().erro).not.toBeNull();
  });

  it('vendas: a escuta de reserva entrega as vendas e é cancelada junto com a principal', () => {
    desligar = sessao.ligarColecoes(vi.fn());
    const i = COLECOES.findIndex(([nome]) => nome === 'vendas');
    const total = escutas.length;
    escutas[i]?.aoFalhar?.(erro);
    expect(escutas).toHaveLength(total + 1);
    const reserva = escutas[total];
    expect(reserva?.alvo).toEqual({ colecao: 'Vendas' });

    reserva?.aoMudar({ docs: [{ id: 'v1', data: () => ({ valorTotal: 10 }) }] });
    expect(sessao.colecoes.vendas.getState().valor).toEqual([{ id: 'v1', valorTotal: 10 }]);

    desligar();
    desligar = () => {};
    expect(escutas[i]?.cancelar).toHaveBeenCalledTimes(1);
    expect(reserva?.cancelar).toHaveBeenCalledTimes(1);
    expect(escutas.every((e) => vi.mocked(e.cancelar).mock.calls.length === 1)).toBe(true);
  });
});
