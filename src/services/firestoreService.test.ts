// M8 (F1-T08, R-0033): um erro de listener avisa quem assinou e não apaga os dados já entregues; o fallback de
// Vendas é cancelado junto com o listener principal. O Firestore é simulado: só o `onSnapshot` importa aqui.
import { beforeEach, describe, expect, it, vi } from 'vitest';

type AoMudar = (snapshot: unknown) => void;
type AoFalhar = (erro: Error) => void;
type Escuta = { alvo: unknown; aoMudar: AoMudar; aoFalhar: AoFalhar | undefined; cancelar: () => void };

const escutas: Escuta[] = [];

const CONTA = { uid: 'u-teste', email: null };
vi.mock('../plataforma/infra/firebase/cliente', () => ({ db: {}, auth: { currentUser: CONTA } }));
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

const servico = await import('./firestoreService');
// Como no App.jsx (F4-T01.a): a fachada usa a sessão aberta depois do login.
await (await import('../app/composicao.firebase')).abrirSessaoDaConta(CONTA);

const ASSINATURAS = [
  'subscribeCategories',
  'subscribeCollections',
  'subscribeEvents',
  'subscribeDeposits',
  'subscribeProducts',
  'subscribeSales',
  'subscribePriceRules',
  'subscribePromotions',
  'subscribePaymentDiscounts',
] as const;

const erro = Object.assign(new Error('Missing or insufficient permissions.'), { code: 'permission-denied' });

/** Falha a escuta `i` e, se ela abrir uma escuta de reserva (Vendas), falha a reserva também. */
function falhar(i: number) {
  const antes = escutas.length;
  escutas[i]?.aoFalhar?.(erro);
  for (const reserva of escutas.slice(antes)) reserva.aoFalhar?.(erro);
}

beforeEach(() => {
  escutas.length = 0;
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

describe('listeners com erro (M8)', () => {
  it.each(ASSINATURAS)('%s: avisa o erro uma vez e não entrega lista vazia no lugar dos dados', (nome) => {
    const aoReceber = vi.fn<(dados: unknown) => void>();
    const aoFalhar = vi.fn<(erro: unknown) => void>();
    servico[nome](aoReceber, aoFalhar);
    expect(escutas).toHaveLength(1);
    expect(escutas[0]?.aoFalhar).toBeTypeOf('function');

    falhar(0);

    expect(aoFalhar).toHaveBeenCalledTimes(1);
    expect(aoFalhar).toHaveBeenCalledWith(erro);
    expect(aoReceber).not.toHaveBeenCalled();
  });

  it.each(ASSINATURAS)('%s: sem quem receba o aviso, o erro não quebra nada', (nome) => {
    const aoReceber = vi.fn<(dados: unknown) => void>();
    servico[nome](aoReceber);
    expect(() => falhar(0)).not.toThrow();
    expect(aoReceber).not.toHaveBeenCalled();
  });

  it('subscribeSales: a escuta de reserva entrega as vendas e é cancelada junto com a principal', () => {
    const aoReceber = vi.fn<(dados: unknown) => void>();
    const cancelar = servico.subscribeSales(aoReceber, vi.fn<(erro: unknown) => void>());
    escutas[0]?.aoFalhar?.(erro);
    expect(escutas).toHaveLength(2);
    expect(escutas[1]?.alvo).toEqual({ colecao: 'Vendas' });

    escutas[1]?.aoMudar({ docs: [{ id: 'v1', data: () => ({ valorTotal: 10 }) }] });
    expect(aoReceber).toHaveBeenCalledWith([{ id: 'v1', valorTotal: 10 }]);

    cancelar();
    expect(escutas[0]?.cancelar).toHaveBeenCalledTimes(1);
    expect(escutas[1]?.cancelar).toHaveBeenCalledTimes(1);
  });
});
