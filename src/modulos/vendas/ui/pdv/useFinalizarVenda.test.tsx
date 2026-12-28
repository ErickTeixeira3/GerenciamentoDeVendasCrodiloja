// @vitest-environment jsdom
// Finalizar a venda (F5-T03.b1; PDVVEN-22, PDVVEN-27, PDVVEN-28; M10). Antes, o carrinho inteiro era limpo depois
// do `await`: um item posto durante "Gravando..." sumia sem ter sido vendido. Agora sai só o que foi enviado.
// Desde a F13-T05 (AF-27; PDVVEN-36), a venda vai com o id do rascunho, e um reenvio da mesma venda não cria outra.
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { criarArmazenamentoDaSessao } from '@plataforma/aplicacao/armazenamentoLocal';
import { bp, centavos } from '@plataforma/dominio/dinheiro';
import { erroApp, falha, sucesso, type Result } from '@plataforma/dominio/erros';
import { criarArmazenamentoEmMemoria } from '@plataforma/infra/adaptadores';
import { toast } from '@plataforma/ui/avisos/toast';
import type { VendaRegistradaNoAparelho } from '../../aplicacao/vendasV2';
import { adicionarAoCarrinho, type ProdutoDoCarrinho } from '../../dominio/checkout/carrinho';
import { criarCarrinhoDaSessao, DESCONTO_MANUAL_ZERADO, type StoreDoCarrinho } from '../carrinho';
import { criarStoreDeVendasPendentes } from '../vendasPendentes';
import { useFinalizarVenda, type RegistrarVenda } from './useFinalizarVenda';
import { vendaDoPdvDeTeste } from '../../../../../tests/suporte/vendaDoPdv';
import { REGISTROS } from '../../../../../tests/suporte/registros';

const botton: ProdutoDoCarrinho = {
  produtoId: 'p1',
  nome: 'Botton',
  precoTabelaCentavos: centavos(1000),
  precoCustoCentavos: centavos(400),
  categoriaId: null,
  colecaoId: null,
};
const adesivo: ProdutoDoCarrinho = { ...botton, produtoId: 'p2', nome: 'Adesivo' };
/** A venda como o PDV a envia (`vendaDoPdvV2`): R$ 20,00 em 2 Bottons, no pix (F13-T06: a venda inteira, tipada). */
const VENDA = vendaDoPdvDeTeste({
  origem: { id: 'o1', nome: 'Feira' },
  formaId: 'pix',
  linhas: [{ produtoId: 'p1', nome: 'Botton', quantidade: 2, precoCentavos: 1000 }],
});

let carrinho: StoreDoCarrinho;
let sucessos: string[];
let erros: string[];
let infos: string[];
const por = (p: ProdutoDoCarrinho) =>
  carrinho.alterar('itens', (itens) => adicionarAoCarrinho(itens, p, null, REGISTROS.elosDePreco));
const quantidades = () => carrinho.getState().itens.map((i) => [i.produtoId, i.quantidade]);

beforeEach(() => {
  let n = 0;
  carrinho = criarCarrinhoDaSessao(
    criarArmazenamentoDaSessao(criarArmazenamentoEmMemoria(), { uid: 'u1', empresaId: 'e1', lojaId: 'l1' }),
    () => `venda-${++n}`,
  );
  sucessos = [];
  erros = [];
  infos = [];
  vi.spyOn(toast, 'info').mockImplementation((m) => void infos.push(m));
  vi.spyOn(toast, 'success').mockImplementation((m) => void sucessos.push(m));
  vi.spyOn(toast, 'error').mockImplementation((m) => void erros.push(m));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** Um registro que só termina quando o teste manda. */
function registroPendente() {
  let concluir: (r: Result<VendaRegistradaNoAparelho>) => void = () => undefined;
  const registrar = vi.fn<RegistrarVenda>(
    () =>
      new Promise((resolver) => {
        concluir = resolver;
      }),
  );
  return { registrar, concluir: (r: Result<VendaRegistradaNoAparelho>) => concluir(r) };
}

describe('useFinalizarVenda', () => {
  it('[M10] o que entra durante a gravação fica no carrinho; sai só o que foi vendido, e a observação', async () => {
    por(botton);
    por(botton);
    carrinho.alterar('observacao', 'troca');
    const { registrar, concluir } = registroPendente();
    const { result } = renderHook(() => useFinalizarVenda(carrinho, registrar));

    let id: Promise<string | null> = Promise.resolve(null);
    act(() => {
      id = result.current.finalizar(VENDA);
    });
    expect(result.current.gravando).toBe(true);
    // Um 2º toque em "Finalizar" não grava de novo (M1, M10).
    await act(async () => expect(await result.current.finalizar(VENDA)).toBeNull());
    expect(registrar).toHaveBeenCalledTimes(1);
    // A venda vai com o id do rascunho (AF-27).
    expect(registrar).toHaveBeenCalledWith(VENDA, 'venda-1');

    por(adesivo);
    por(botton);
    await act(async () => {
      concluir(sucesso({ id: 'v1', noServidor: Promise.resolve(sucesso(undefined)) }));
      expect(await id).toBe('v1');
    });
    expect(result.current.gravando).toBe(false);
    expect(quantidades()).toEqual([
      ['p1', 1],
      ['p2', 1],
    ]);
    expect(carrinho.getState().observacao).toBe('');
    expect(sucessos).toEqual(['Venda registrada com sucesso!']);
    // O que sobrou é outra venda, com outro id.
    expect(carrinho.getState().vendaId).toBe('venda-2');
  });

  it('erro: aviso com a mensagem e o carrinho mantido (PDVVEN-28)', async () => {
    por(botton);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const registrar = vi.fn<RegistrarVenda>(async () => falha(erroApp('x.y', { causa: new Error('sem rede') })));
    const { result } = renderHook(() => useFinalizarVenda(carrinho, registrar));
    await act(async () => expect(await result.current.finalizar(VENDA)).toBeNull());
    expect(erros).toEqual(['Houve um erro ao registrar a venda: sem rede']);
    expect(quantidades()).toEqual([['p1', 1]]);
    expect(sucessos).toEqual([]);
    // Tentar de novo usa o mesmo id.
    expect(carrinho.getState().vendaId).toBe('venda-1');
  });

  it('[AF-27, PDVVEN-36] a venda já registrada no aparelho não é gravada de novo: aviso e carrinho limpo', async () => {
    por(botton);
    carrinho.alterar('observacao', 'troca');
    const arm = criarArmazenamentoDaSessao(criarArmazenamentoEmMemoria(), { uid: 'u1', empresaId: 'e1', lojaId: 'l1' });
    const vendasPendentes = criarStoreDeVendasPendentes(arm);
    const registrar = vi.fn<RegistrarVenda>(async (_venda, vendaId) =>
      sucesso({ id: vendaId ?? '?', noServidor: Promise.resolve(sucesso(undefined)), jaRegistrada: true }),
    );
    const { result } = renderHook(() => useFinalizarVenda(carrinho, registrar, { vendasPendentes }));
    await act(async () => expect(await result.current.finalizar(VENDA)).toBe('venda-1'));
    expect(infos).toEqual(['Esta venda já estava registrada. O carrinho foi limpo.']);
    expect(sucessos).toEqual([]);
    expect(vendasPendentes.getState().pendentes).toEqual([]);
    expect(carrinho.getState().itens).toEqual([]);
    expect(carrinho.getState().observacao).toBe('');
    expect(carrinho.getState()).not.toHaveProperty('vendaId');
  });

  it('a recusa do servidor, depois, só vai para o console (A6) e esvaziar o carrinho zera descontos', async () => {
    por(botton);
    carrinho.alterar('descontoManual', { modo: 'percentual', bp: bp(1000) });
    carrinho.alterar('descontosDesligados', ['forma:pix']);
    const console_ = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const recusa = erroApp('acesso.negado', { causa: 'regras' });
    const registrar = vi.fn<RegistrarVenda>(async () =>
      sucesso({ id: 'v2', noServidor: Promise.resolve(falha(recusa)) }),
    );
    const { result } = renderHook(() => useFinalizarVenda(carrinho, registrar));
    await act(async () => expect(await result.current.finalizar(VENDA)).toBe('v2'));
    expect(console_).toHaveBeenCalledWith('Venda recusada pelo servidor:', 'regras');
    expect(carrinho.getState().itens).toEqual([]);
    expect(carrinho.getState().descontoManual).toEqual(DESCONTO_MANUAL_ZERADO);
    expect(carrinho.getState().descontosDesligados).toEqual([]);
    expect(carrinho.getState()).not.toHaveProperty('vendaId');
  });

  it('F9-T05: registra em pendentes, limpa na confirmação e move para rejeitadas com erro e aviso na recusa', async () => {
    const arm = criarArmazenamentoDaSessao(criarArmazenamentoEmMemoria(), { uid: 'u1', empresaId: 'e1', lojaId: 'l1' });
    const vendasPendentes = criarStoreDeVendasPendentes(arm);
    const registrarErro = vi.fn<(erro: unknown) => void>();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    por(botton);
    let resolverServidor: (r: Result<void>) => void = () => undefined;
    const registrar = vi.fn<RegistrarVenda>(() =>
      Promise.resolve(
        sucesso({
          id: 'v-off',
          noServidor: new Promise((res) => {
            resolverServidor = res;
          }),
        }),
      ),
    );
    const { result } = renderHook(() =>
      useFinalizarVenda(carrinho, registrar, { vendasPendentes, registrarErro, agoraMs: () => 5000 }),
    );

    await act(async () => expect(await result.current.finalizar(VENDA)).toBe('v-off'));
    expect(vendasPendentes.getState().pendentes).toHaveLength(1);
    expect(vendasPendentes.getState().pendentes[0]?.rascunho.itens).toHaveLength(1);
    // F11-T03 (AF-03): o valor da pendente é o `totalCentavos` da venda (antes, 0).
    expect(vendasPendentes.getState().pendentes[0]?.totalCentavos).toBe(2000);

    await act(async () => {
      resolverServidor(falha(erroApp('acesso.negado', { causa: 'regra-servidor' })));
      await Promise.resolve();
    });
    expect(vendasPendentes.getState().pendentes).toEqual([]);
    expect(vendasPendentes.getState().rejeitadas).toHaveLength(1);
    expect(vendasPendentes.getState().rejeitadas[0]?.codigoErro).toBe('acesso.negado');
    expect(registrarErro).toHaveBeenCalledTimes(1);
    expect(erros).toHaveLength(1);
  });
});
