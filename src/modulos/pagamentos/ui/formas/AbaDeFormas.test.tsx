// @vitest-environment jsdom
// A aba das formas de pagamento (F5-T06.d; REGRA-30 a REGRA-33; M5, M12): um cartão por forma, o formato misturado
// de hoje normalizado, a edição que não se perde com um snapshot novo e a gravação; sem violações graves.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { sucesso, type Result } from '@plataforma/dominio/erros';
import { toast } from '@plataforma/ui/avisos/toast';
import { criarStoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import { violacoesGraves } from '../../../../../tests/suporte/axe';
import type { ConfigDeTelaV1 } from '../stores';
import { AbaDeFormas } from './AbaDeFormas';
import type { DependenciasDePagamentos } from './dependencias';
import { ProvedorDePagamentos } from './ProvedorDePagamentos';

type Acao = (...argumentos: unknown[]) => Promise<Result<unknown>>;
let dependencias: DependenciasDePagamentos;
let avisos: string[];

const montar = (inicial: ConfigDeTelaV1) => {
  const formas = criarStoreDeColecao<ConfigDeTelaV1>({});
  formas.receber(inicial);
  dependencias = { formas, salvar: vi.fn<Acao>(() => Promise.resolve(sucesso(undefined))) };
  render(
    <ProvedorDePagamentos valor={dependencias}>
      <AbaDeFormas />
    </ProvedorDePagamentos>,
  );
  return formas;
};
const campo = (nome: string) =>
  screen
    .getAllByLabelText(nome)
    .find((e): e is HTMLInputElement => e instanceof HTMLInputElement && e.type === 'number')!;

beforeEach(() => {
  avisos = [];
  for (const tipo of ['success', 'error', 'warning'] as const)
    vi.spyOn(toast, tipo).mockImplementation((m) => void avisos.push(m));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('AbaDeFormas', () => {
  it('os 4 cartões, com o formato antigo normalizado (M5); sem violações graves', async () => {
    montar({ pix: { ativo: true, tipo: 'pct', valor: 10 } });
    for (const nome of ['Pix', 'Dinheiro', 'Cartão de Débito', 'Cartão de Crédito'])
      expect(screen.getByRole('heading', { name: nome })).toBeTruthy();
    expect(campo('DESCONTO (PROMOÇÃO) – Pix').value).toBe('10');
    expect(screen.getAllByText('Ativo')).toHaveLength(1);
    expect(await violacoesGraves()).toEqual([]);
  });

  it('M12: a edição não se perde quando chega um snapshot novo; grava o que está na tela', async () => {
    const formas = montar({ debito: { taxa: { ativo: true, tipo: 'pct', valor: 2 } } });
    fireEvent.change(campo('TAXA (CUSTO) – Cartão de Débito'), { target: { value: '3.5' } });
    act(() => formas.receber({ debito: { taxa: { ativo: true, tipo: 'pct', valor: 9 } } }));
    expect(campo('TAXA (CUSTO) – Cartão de Débito').value).toBe('3.5');
    fireEvent.click(screen.getByLabelText('Ligar TAXA (CUSTO) – Pix'));
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: /Salvar Configurações/ })));
    expect(dependencias.salvar).toHaveBeenCalledWith(
      expect.objectContaining({
        debito: expect.objectContaining({ taxa: { ativo: true, tipo: 'pct', valor: 3.5 } }),
        pix: expect.objectContaining({ taxa: { ativo: true, tipo: 'pct', valor: 0 } }),
      }),
    );
    expect(avisos).toEqual(['Taxas e descontos salvos com sucesso!']);
  });

  it('depois de salvar, volta a acompanhar o servidor: a mudança de outro aparelho chega (R-0117)', async () => {
    const formas = montar({ debito: { taxa: { ativo: true, tipo: 'pct', valor: 2 } } });
    fireEvent.change(campo('TAXA (CUSTO) – Cartão de Débito'), { target: { value: '3.5' } });
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: /Salvar Configurações/ })));
    act(() => formas.receber({ debito: { taxa: { ativo: true, tipo: 'pct', valor: 4 } } }));
    expect(campo('TAXA (CUSTO) – Cartão de Débito').value).toBe('4');
  });

  it('antes da 1ª edição, acompanha o que chega do servidor', () => {
    const formas = montar({});
    act(() => formas.receber({ dinheiro: { desconto: { ativo: true, tipo: 'val', valor: 2 } } }));
    expect(campo('DESCONTO (PROMOÇÃO) – Dinheiro').value).toBe('2');
  });

  it('F7-T10: recusa percentual de taxa ou desconto acima de 100%', async () => {
    montar({ pix: { taxa: { ativo: true, tipo: 'pct', valor: 2 } } });
    fireEvent.change(campo('TAXA (CUSTO) – Pix'), { target: { value: '101' } });
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: /Salvar Configurações/ })));
    expect(avisos).toEqual(['Percentuais de taxa ou desconto não podem ultrapassar 100%!']);
    expect(dependencias.salvar).not.toHaveBeenCalled();
  });

  it('mantém salvar desabilitado antes do 1º snapshot para não sobrescrever com padrões vazios', async () => {
    const formas = criarStoreDeColecao<ConfigDeTelaV1>({});
    dependencias = { formas, salvar: vi.fn<Acao>(() => Promise.resolve(sucesso(undefined))) };
    render(
      <ProvedorDePagamentos valor={dependencias}>
        <AbaDeFormas />
      </ProvedorDePagamentos>,
    );
    const botao = screen.getByRole('button', { name: /Salvar Configurações/ }) as HTMLButtonElement;
    expect(botao.disabled).toBe(true);
    await act(async () => void fireEvent.click(botao));
    expect(dependencias.salvar).not.toHaveBeenCalled();
    act(() => formas.receber({ pix: { desconto: { ativo: true, tipo: 'pct', valor: 10 } } }));
    expect(botao.disabled).toBe(false);
    await act(async () => void fireEvent.click(botao));
    expect(dependencias.salvar).toHaveBeenCalledWith(
      expect.objectContaining({ pix: expect.objectContaining({ desconto: { ativo: true, tipo: 'pct', valor: 10 } }) }),
    );
  });
});
