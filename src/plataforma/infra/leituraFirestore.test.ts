// O leitor do Firestore com o SDK simulado (F14-T05, AF-31, AF-51): sem rede, cada leitura usa o cache; fora dele,
// falha com `rede.indisponivel`, e nunca devolve "não existe" ou vazio no lugar da falha. O comportamento real do cache
// é testado no emulador (`tests/integracao/falhasDeLeitura.test.ts`).
import { beforeEach, describe, expect, it, vi } from 'vitest';

interface DocFalso {
  readonly exists: () => boolean;
  readonly data: () => Record<string, unknown> | undefined;
  readonly metadata: { readonly fromCache: boolean };
}
interface ConsultaFalsa {
  readonly docs: readonly { readonly id: string; readonly data: () => Record<string, unknown> }[];
  readonly size: number;
}

const sdk = vi.hoisted(() => ({
  getDoc: vi.fn<(ref: unknown) => Promise<DocFalso>>(),
  getDocFromCache: vi.fn<(ref: unknown) => Promise<DocFalso>>(),
  getDocFromServer: vi.fn<(ref: unknown) => Promise<DocFalso>>(),
  getDocs: vi.fn<(q: unknown) => Promise<ConsultaFalsa>>(),
  getDocsFromCache: vi.fn<(q: unknown) => Promise<ConsultaFalsa>>(),
  getDocsFromServer: vi.fn<(q: unknown) => Promise<ConsultaFalsa>>(),
  getCountFromServer: vi.fn<(q: unknown) => Promise<{ data: () => { count: number } }>>(),
}));

vi.mock('firebase/firestore', () => ({
  doc: (_db: unknown, caminho: string) => ({ caminho }),
  collection: (_db: unknown, caminho: string) => ({ caminho }),
  query: (ref: unknown) => ref,
  where: () => ({}),
  orderBy: () => ({}),
  limit: () => ({}),
  startAfter: () => ({}),
  documentId: () => '__name__',
  onSnapshot: () => () => undefined,
  ...sdk,
}));

import { erroApp } from '../dominio/erros';
import { criarRegistroDeColecoes, declararColecao } from '../registros/colecoes';
import { criarCaminhos } from '../tenancy/caminhos';
import { criarLeitorFirestore } from './leitura';

const CONTEXTO = { empresaId: 'crodiloja', lojaId: 'principal' };
const leitor = criarLeitorFirestore(
  {} as never,
  criarCaminhos(
    { tipo: 'raiz', contextoDaRaiz: CONTEXTO },
    CONTEXTO,
    criarRegistroDeColecoes([declararColecao('loja', 'Vendas', { dono: 'vendas' })]),
  ),
);
const VENDA = { colecao: 'loja/Vendas', id: 'v1' };

const erroDoSdk = (code: string) => Object.assign(new Error(code), { code });
const SEM_REDE = erroDoSdk('unavailable');
const documento = (dados: Record<string, unknown> | null): DocFalso => ({
  exists: () => dados !== null,
  data: () => dados ?? undefined,
  metadata: { fromCache: false },
});
const consulta = (...ids: string[]): ConsultaFalsa => ({
  docs: ids.map((id) => ({ id, data: () => ({ id }) })),
  size: ids.length,
});

beforeEach(() => {
  for (const f of Object.values(sdk)) f.mockReset();
});

describe('leitor do Firestore com falha simulada (F14-T05)', () => {
  it('lerDocumento: "não existe" é null; sem rede, o cache; fora dele, rede.indisponivel', async () => {
    sdk.getDoc.mockResolvedValueOnce(documento(null));
    expect(await leitor.lerDocumento(VENDA)).toBeNull();

    sdk.getDoc.mockRejectedValue(SEM_REDE);
    sdk.getDocFromCache.mockResolvedValueOnce(documento({ total: 1 }));
    expect(await leitor.lerDocumento(VENDA)).toEqual({ total: 1 });
    sdk.getDocFromCache.mockResolvedValueOnce(documento(null));
    expect(await leitor.lerDocumento(VENDA)).toBeNull();

    // [AF-51 corrigido] Antes, fora do cache, o leitor devolvia null, e a venda que existe parecia não existir.
    sdk.getDocFromCache.mockRejectedValueOnce(SEM_REDE);
    await expect(leitor.lerDocumento(VENDA)).rejects.toMatchObject({ codigo: 'rede.indisponivel' });

    sdk.getDoc.mockRejectedValueOnce(erroDoSdk('permission-denied'));
    await expect(leitor.lerDocumento(VENDA)).rejects.toMatchObject({ codigo: 'acesso.negado' });
  });

  it('consultas: sem rede, o cache; se nem ele puder ser lido, rede.indisponivel em vez de lista vazia', async () => {
    sdk.getDocs.mockRejectedValue(SEM_REDE);
    sdk.getDocsFromCache.mockResolvedValueOnce(consulta('v1'));
    expect(await leitor.consultarColecao('loja/Vendas', [])).toEqual([{ id: 'v1', dados: { id: 'v1' } }]);

    sdk.getDocsFromCache.mockRejectedValueOnce(new Error('cache fechado'));
    await expect(leitor.consultarColecao('loja/Vendas', [])).rejects.toMatchObject({ codigo: 'rede.indisponivel' });
    sdk.getDocsFromCache.mockRejectedValueOnce(new Error('cache fechado'));
    await expect(leitor.consultarColecaoPaginada('loja/Vendas', { filtros: [], limite: 10 })).rejects.toMatchObject({
      codigo: 'rede.indisponivel',
    });

    sdk.getDocs.mockRejectedValueOnce(erroDoSdk('resource-exhausted'));
    await expect(leitor.consultarColecao('loja/Vendas', [])).rejects.toMatchObject({ codigo: 'cota.esgotada' });
  });

  it('lerVersaoVigente: a falha da consulta das versões chega a quem lê', async () => {
    sdk.getDocs.mockRejectedValueOnce(erroDoSdk('permission-denied'));
    await expect(leitor.lerVersaoVigente(VENDA, new Date())).rejects.toMatchObject({ codigo: 'acesso.negado' });
  });

  it('contarColecao: sem rede, conta o cache; se nem ele puder ser lido, rede.indisponivel em vez de 0', async () => {
    sdk.getCountFromServer.mockResolvedValueOnce({ data: () => ({ count: 7 }) });
    expect(await leitor.contarColecao('loja/Vendas')).toBe(7);

    sdk.getCountFromServer.mockRejectedValue(SEM_REDE);
    sdk.getDocsFromCache.mockResolvedValueOnce(consulta('v1', 'v2'));
    expect(await leitor.contarColecao('loja/Vendas')).toBe(2);
    sdk.getDocsFromCache.mockRejectedValueOnce(new Error('cache fechado'));
    await expect(leitor.contarColecao('loja/Vendas')).rejects.toMatchObject({ codigo: 'rede.indisponivel' });
  });

  it('lerDoServidor e consultarNoServidor: sem rede, rede.indisponivel, sem o cache', async () => {
    sdk.getDocFromServer.mockRejectedValueOnce(SEM_REDE);
    await expect(leitor.lerDoServidor(VENDA)).rejects.toEqual(erroApp('rede.indisponivel', { causa: SEM_REDE }));
    sdk.getDocsFromServer.mockRejectedValueOnce(SEM_REDE);
    await expect(leitor.consultarNoServidor('loja/Vendas')).rejects.toEqual(
      erroApp('rede.indisponivel', { causa: SEM_REDE }),
    );
    expect(sdk.getDocFromCache).not.toHaveBeenCalled();
    expect(sdk.getDocsFromCache).not.toHaveBeenCalled();
  });

  it('leituras só do cache: fora dele, null ou vazio; outra falha chega a quem lê', async () => {
    sdk.getDocFromCache.mockRejectedValueOnce(SEM_REDE);
    expect(await leitor.lerDoCache(VENDA)).toBeNull();
    sdk.getDocFromCache.mockResolvedValueOnce(documento({ total: 2 }));
    expect(await leitor.lerDoCache(VENDA)).toEqual({ total: 2 });
    sdk.getDocFromCache.mockRejectedValueOnce(erroDoSdk('internal'));
    await expect(leitor.lerDoCache(VENDA)).rejects.toMatchObject({ codigo: 'erro.inesperado' });

    sdk.getDocsFromCache.mockRejectedValueOnce(SEM_REDE);
    expect(await leitor.lerColecaoDoCache('loja/Vendas')).toEqual([]);
    sdk.getDocsFromCache.mockRejectedValueOnce(erroDoSdk('internal'));
    await expect(leitor.lerColecaoDoCache('loja/Vendas')).rejects.toMatchObject({ codigo: 'erro.inesperado' });
  });
});
