// @vitest-environment jsdom
// O atalho "Definir estoque" do formulário do produto (F7-T08, F15-T03.a, F15-T05.b; PROD-18; AF-61): aplica o número
// digitado no depósito, e o campo vazio não vale 0 (antes, apagar o número e aplicar zerava o saldo).
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { sucesso } from '@plataforma/dominio/erros';
import { toast } from '@plataforma/ui/avisos/toast';
import type { StoreDeSelecao } from '@plataforma/ui/dados/selecao';
import { criarStoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import { depositoDeTeste, produtoDeTeste, storeCarregada } from '../../../../../tests/suporte/entidades';
import type { AcoesDoEstoque, DependenciasDoEstoque } from '../dependencias';
import { ProvedorDoEstoque } from '../ProvedorDoEstoque';
import { SlotDefinirEstoque } from './SlotDefinirEstoque';

const PRODUTO = {
  ...produtoDeTeste({ id: 'p1', nome: 'Botton', precoCentavos: 1000 }),
  estoque: 7,
  estoquePorDeposito: { d1: 5, d2: 2 },
};
const definir = vi.fn<AcoesDoEstoque['definir']>(async () => sucesso(undefined));

beforeEach(() => {
  vi.spyOn(toast, 'success').mockImplementation(() => undefined);
  vi.spyOn(toast, 'warning').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  definir.mockClear();
  vi.restoreAllMocks();
});

function abrir() {
  const selecionada = criarStoreDeColecao('d1');
  selecionada.receber('d1');
  const depositoSelecionado: StoreDeSelecao = Object.assign(selecionada, {
    escolher: (id: string) => selecionada.receber(id),
  });
  const valor = {
    listas: { depositos: storeCarregada([depositoDeTeste('d1', 'Loja', true), depositoDeTeste('d2', 'Van')]) },
    depositoSelecionado,
    acoes: { definir },
  } as unknown as DependenciasDoEstoque;
  render(
    <ProvedorDoEstoque valor={valor}>
      <SlotDefinirEstoque dados={{ produto: PRODUTO }} />
    </ProvedorDoEstoque>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Definir estoque' }));
  return screen.getByRole('spinbutton');
}

const aplicar = async (campo: HTMLElement, valor: string) => {
  fireEvent.change(campo, { target: { value: valor } });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }));
  });
};

it('aplica o número digitado no depósito escolhido, com o saldo que a tela mostrava', async () => {
  await aplicar(abrir(), '9');
  expect(definir).toHaveBeenCalledWith({ produtoId: 'p1', novo: 9, depositoId: 'd1', estoqueNaTela: 5 });
  expect(toast.success).toHaveBeenCalledTimes(1);
});

it('[AF-61] o campo vazio e a quantidade com casa decimal são recusados com aviso; o 0 digitado vale', async () => {
  const campo = abrir();
  await aplicar(campo, '');
  await aplicar(campo, '1.5');
  expect(definir).not.toHaveBeenCalled();
  expect(toast.warning).toHaveBeenCalledTimes(2);
  await aplicar(campo, '0');
  expect(definir).toHaveBeenCalledWith(expect.objectContaining({ novo: 0 }));
});
