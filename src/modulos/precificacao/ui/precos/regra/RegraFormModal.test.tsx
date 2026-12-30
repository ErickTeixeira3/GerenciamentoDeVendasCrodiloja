// @vitest-environment jsdom
// O formulário da regra de preço (F5-T06.b; REGRA-09 a REGRA-17; M12): nasce da regra uma vez só, valida como hoje e
// grava o documento de hoje; não fecha no ESC; sem violações graves. Desde a F13-T04, recebe e grava as entidades, com
// o dinheiro em centavos e o percentual em bp (D-97, B), nos mesmos cenários.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { erroApp, falha, sucesso, type Result } from '@plataforma/dominio/erros';
import { toast } from '@plataforma/ui/avisos/toast';
import { violacoesGraves } from '../../../../../../tests/suporte/axe';
import {
  classificacaoDeTeste,
  dadosDaRegra,
  origemDeTeste,
  pct,
  produtoDeTeste,
  reais,
  regraDeTeste,
} from '../../../../../../tests/suporte/entidades';
import type { RegraCadastrada } from '../../../dominio/regra';
import type { AcoesDasRegras } from '../dependencias';
import { RegraFormModal } from './RegraFormModal';

type Acao = (...argumentos: unknown[]) => Promise<Result<unknown>>;
const ORIGENS = [origemDeTeste('o1', 'Feira A'), origemDeTeste('o2', 'Loja B')];
const REGRA: RegraCadastrada = {
  ...regraDeTeste('o1', {
    nome: 'Regra - Feira A',
    ativo: false,
    comissao: reais(5),
    descontoPadrao: pct(10),
    precosPorCategoria: { c1: 1500 },
    precosPorProduto: { p1: 1200 },
  }),
  id: 'r1',
};
const PRODUTOS = [
  produtoDeTeste({ id: 'p1', nome: 'Botton', precoCentavos: 1000, categoriaId: 'c1' }),
  produtoDeTeste({ id: 'p2', nome: 'Adesivo', precoCentavos: 300, categoriaId: 'c1', ativo: false }),
];
const CATEGORIAS = [classificacaoDeTeste('c1', 'Bottons')];

let acoes: AcoesDasRegras;
let aoFechar: ReturnType<typeof vi.fn<() => void>>;
let avisos: string[];

beforeEach(() => {
  avisos = [];
  for (const tipo of ['success', 'warning', 'error'] as const)
    vi.spyOn(toast, tipo).mockImplementation((m) => void avisos.push(m));
  acoes = {
    criar: vi.fn<Acao>(() => Promise.resolve(sucesso(undefined))),
    atualizar: vi.fn<Acao>(() => Promise.resolve(sucesso(undefined))),
    alternarAtivo: vi.fn<Acao>(() => Promise.resolve(sucesso(undefined))),
    excluir: vi.fn<Acao>(() => Promise.resolve(sucesso(undefined))),
  };
  aoFechar = vi.fn<() => void>();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const elemento = (regra: RegraCadastrada | null, regras: readonly RegraCadastrada[] = [REGRA]) => (
  <RegraFormModal
    regra={regra}
    origens={ORIGENS}
    regras={regras}
    produtos={PRODUTOS}
    categorias={CATEGORIAS}
    colecoes={[]}
    acoes={acoes}
    aoFechar={aoFechar}
  />
);
const campo = (nome: string) =>
  screen.getAllByLabelText(nome).find((e): e is HTMLInputElement => e instanceof HTMLInputElement)!;
const salvar = async (nome: string) => {
  await act(async () => void fireEvent.click(screen.getByRole('button', { name: nome })));
};

describe('RegraFormModal', () => {
  it('edição: mostra a regra, as abas com contagem e o resumo; sem violações graves', async () => {
    render(elemento(REGRA));
    expect(screen.getByRole('dialog', { name: 'Editar Regra de Preço' })).toBeTruthy();
    const origem = screen.getByLabelText(/Origem Vinculada/) as HTMLSelectElement;
    expect([origem.value, origem.disabled]).toEqual(['o1', true]);
    expect(campo('Comissão Padrão das Vendas').value).toBe('R$ 5,00');
    expect(campo('Desconto Padrão no PDV').value).toBe('10');
    expect(screen.getByRole('button', { name: /^2\. Preço por Categoria\s*1$/ })).toBeTruthy();
    expect(screen.getByText('1 Produto(s)')).toBeTruthy();
    expect(await violacoesGraves()).toEqual([]);
  });

  it('M12: um snapshot novo das listas (e da regra) não apaga o que foi digitado', () => {
    const { rerender } = render(elemento(REGRA));
    fireEvent.change(campo('Comissão Padrão das Vendas'), { target: { value: '789' } });
    rerender(elemento({ ...REGRA }, [{ ...REGRA }]));
    expect(campo('Comissão Padrão das Vendas').value).toBe('R$ 7,89');
  });

  it('não fecha no ESC; o X fecha', () => {
    render(elemento(REGRA));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(aoFechar).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(aoFechar).toHaveBeenCalledTimes(1);
  });

  it('grava o documento de hoje: preços das abas, só os maiores que zero, e o "ativo" da regra', async () => {
    render(elemento(REGRA));
    fireEvent.click(screen.getByRole('button', { name: /4\. Produtos Específicos/ }));
    expect(screen.queryByText('Adesivo')).toBeNull();
    expect(screen.getByText('+R$ 2,00')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /2\. Preço por Categoria/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Remover preço da categoria: / }));
    await salvar('Salvar Alterações');
    expect(acoes.atualizar).toHaveBeenCalledWith(
      'r1',
      dadosDaRegra('o1', {
        nome: 'Regra - Feira A',
        ativo: false,
        comissao: reais(5),
        descontoPadrao: pct(10),
        precosPorProduto: { p1: 1200 },
      }),
    );
    expect(avisos).toEqual(['Regra de preço para "Feira A" atualizada com sucesso!']);
    expect(aoFechar).toHaveBeenCalled();
  });

  it('nova: 1ª origem livre; comissão ligada sem valor avisa e volta à aba geral; erro mantém aberto', async () => {
    render(elemento(null));
    expect((screen.getByLabelText(/Origem Vinculada/) as HTMLSelectElement).value).toBe('o2');
    fireEvent.click(screen.getByLabelText('Ativar comissão'));
    fireEvent.click(screen.getByRole('button', { name: /2\. Preço por Categoria/ }));
    await salvar('Criar Regra');
    expect(avisos).toEqual(['Informe um valor válido para a comissão padrão!']);
    expect(screen.getByRole('button', { name: /1\. Origem/, pressed: true })).toBeTruthy();

    acoes = { ...acoes, criar: vi.fn<Acao>(() => Promise.resolve(falha(erroApp('rede.indisponivel')))) };
    cleanup();
    render(elemento(null));
    fireEvent.click(screen.getByLabelText('Ativar desconto'));
    fireEvent.change(campo('Desconto Padrão no PDV'), { target: { value: '5' } });
    avisos = [];
    await salvar('Criar Regra');
    expect(acoes.criar).toHaveBeenCalledWith(
      expect.objectContaining({ origemId: 'o2', nome: 'Regra - Loja B', ativo: true, comissao: null }),
    );
    expect(avisos).toEqual(['Erro ao salvar regra: Falha de conexão. Verifique sua internet.']);
    expect(aoFechar).not.toHaveBeenCalled();
  });

  it('sem origem livre: o aviso e o botão de criar desligado', () => {
    render(elemento(null, [REGRA, { ...REGRA, id: 'r2', origemId: 'o2' }]));
    expect(screen.getByText(/Todas as origens cadastradas já possuem/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Criar Regra' }).hasAttribute('disabled')).toBe(true);
  });

  it('F7-T10: recusa comissão ou desconto percentual acima de 100%', async () => {
    render(elemento(null));
    fireEvent.click(screen.getByLabelText('Ativar comissão'));
    fireEvent.change(campo('Comissão Padrão das Vendas'), { target: { value: '120' } });
    await salvar('Criar Regra');
    expect(avisos).toEqual(['A comissão percentual não pode ultrapassar 100%!']);
    expect(acoes.criar).not.toHaveBeenCalled();

    avisos = [];
    fireEvent.change(campo('Comissão Padrão das Vendas'), { target: { value: '10' } });
    fireEvent.click(screen.getByLabelText('Ativar desconto'));
    fireEvent.change(campo('Desconto Padrão no PDV'), { target: { value: '105' } });
    await salvar('Criar Regra');
    expect(avisos).toEqual(['O desconto percentual não pode ultrapassar 100%!']);
    expect(acoes.criar).not.toHaveBeenCalled();
  });
});
