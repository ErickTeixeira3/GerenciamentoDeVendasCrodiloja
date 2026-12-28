// @vitest-environment jsdom
// A aba das formas de pagamento (F5-T06.d; REGRA-30 a REGRA-33; M5, M12): um cartão por forma, as que não estão no
// documento desligadas, a edição que não se perde com um snapshot novo e a gravação; sem violações graves. Desde a
// F13-T04, a aba recebe as formas gravadas (as entidades) e grava a configuração em centavos e bp.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { sucesso, type Result } from '@plataforma/dominio/erros';
import { toast } from '@plataforma/ui/avisos/toast';
import { criarStoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import { violacoesGraves } from '../../../../../tests/suporte/axe';
import { formasGravadas, pct, reais } from '../../../../../tests/suporte/entidades';
import type { ConfiguracaoDasFormas } from '../../dominio/configuracao';
import { AbaDeFormas } from './AbaDeFormas';
import type { DependenciasDePagamentos } from './dependencias';
import { ProvedorDePagamentos } from './ProvedorDePagamentos';
import { REGISTROS } from '../../../../../tests/suporte/registros';

type Acao = (...argumentos: unknown[]) => Promise<Result<unknown>>;
let dependencias: DependenciasDePagamentos;
let avisos: string[];

const montar = (inicial: ConfiguracaoDasFormas | null) => {
  const formas = criarStoreDeColecao<ConfiguracaoDasFormas | null>(null);
  formas.receber(inicial);
  dependencias = {
    formas,
    formasRegistradas: REGISTROS.formasDePagamento,
    salvar: vi.fn<Acao>(() => Promise.resolve(sucesso(undefined))),
  };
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
  it('os 4 cartões, com as formas que não estão no documento desligadas (M5); sem violações graves', async () => {
    montar(formasGravadas({ pix: { desconto: { ativo: true, ajuste: pct(10) } } }));
    for (const nome of ['Pix', 'Dinheiro', 'Cartão de Débito', 'Cartão de Crédito'])
      expect(screen.getByRole('heading', { name: nome })).toBeTruthy();
    expect(campo('DESCONTO (PROMOÇÃO) – Pix').value).toBe('10');
    expect(screen.getAllByText('Ativo')).toHaveLength(1);
    expect(await violacoesGraves()).toEqual([]);
  });

  it('M12: a edição não se perde quando chega um snapshot novo; grava o que está na tela', async () => {
    const formas = montar(formasGravadas({ debito: { taxa: { ativo: true, ajuste: pct(2) } } }));
    fireEvent.change(campo('TAXA (CUSTO) – Cartão de Débito'), { target: { value: '3.5' } });
    act(() => formas.receber(formasGravadas({ debito: { taxa: { ativo: true, ajuste: pct(9) } } })));
    expect(campo('TAXA (CUSTO) – Cartão de Débito').value).toBe('3.5');
    fireEvent.click(screen.getByLabelText('Ligar TAXA (CUSTO) – Pix'));
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: /Salvar Configurações/ })));
    // A taxa do Pix ligada sem valor vai desligada, como o repositório a gravava antes (só vale com valor > 0).
    expect(dependencias.salvar).toHaveBeenCalledWith(
      expect.objectContaining({
        debito: expect.objectContaining({ taxa: { ativo: true, ajuste: pct(3.5) } }),
        pix: expect.objectContaining({ taxa: { ativo: false, ajuste: pct(0) } }),
      }),
    );
    expect(avisos).toEqual(['Taxas e descontos salvos com sucesso!']);
  });

  it('depois de salvar, volta a acompanhar o servidor: a mudança de outro aparelho chega (R-0117)', async () => {
    const formas = montar(formasGravadas({ debito: { taxa: { ativo: true, ajuste: pct(2) } } }));
    fireEvent.change(campo('TAXA (CUSTO) – Cartão de Débito'), { target: { value: '3.5' } });
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: /Salvar Configurações/ })));
    act(() => formas.receber(formasGravadas({ debito: { taxa: { ativo: true, ajuste: pct(4) } } })));
    expect(campo('TAXA (CUSTO) – Cartão de Débito').value).toBe('4');
  });

  it('antes da 1ª edição, acompanha o que chega do servidor', () => {
    const formas = montar({});
    act(() => formas.receber(formasGravadas({ dinheiro: { desconto: { ativo: true, ajuste: reais(2) } } })));
    expect(campo('DESCONTO (PROMOÇÃO) – Dinheiro').value).toBe('2');
  });

  it('F7-T10: recusa percentual de taxa ou desconto acima de 100%', async () => {
    montar(formasGravadas({ pix: { taxa: { ativo: true, ajuste: pct(2) } } }));
    fireEvent.change(campo('TAXA (CUSTO) – Pix'), { target: { value: '101' } });
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: /Salvar Configurações/ })));
    expect(avisos).toEqual(['Percentuais de taxa ou desconto não podem ultrapassar 100%!']);
    expect(dependencias.salvar).not.toHaveBeenCalled();
  });

  it('mantém salvar desabilitado antes do 1º snapshot para não sobrescrever com padrões vazios', async () => {
    const formas = criarStoreDeColecao<ConfiguracaoDasFormas | null>(null);
    dependencias = {
      formas,
      formasRegistradas: REGISTROS.formasDePagamento,
      salvar: vi.fn<Acao>(() => Promise.resolve(sucesso(undefined))),
    };
    render(
      <ProvedorDePagamentos valor={dependencias}>
        <AbaDeFormas />
      </ProvedorDePagamentos>,
    );
    const botao = screen.getByRole('button', { name: /Salvar Configurações/ }) as HTMLButtonElement;
    expect(botao.disabled).toBe(true);
    await act(async () => void fireEvent.click(botao));
    expect(dependencias.salvar).not.toHaveBeenCalled();
    act(() => formas.receber(formasGravadas({ pix: { desconto: { ativo: true, ajuste: pct(10) } } })));
    expect(botao.disabled).toBe(false);
    await act(async () => void fireEvent.click(botao));
    expect(dependencias.salvar).toHaveBeenCalledWith(
      expect.objectContaining({ pix: expect.objectContaining({ desconto: { ativo: true, ajuste: pct(10) } }) }),
    );
  });
});
