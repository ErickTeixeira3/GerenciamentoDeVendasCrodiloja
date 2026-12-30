// @vitest-environment jsdom
// A seção Regras de Preço (F5-T06; REGRA-01 a REGRA-08): o título, a barra de abas com as contagens, a ação da aba no
// cabeçalho, e a aba de origens (indicadores, cartões, pausar, excluir, PDV e o botão desligado com todas as origens
// com regra); sem violações graves. Desde a F13-T04, a tela recebe as entidades (D-97, B), com os mesmos cenários.
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { sucesso, type Result } from '@plataforma/dominio/erros';
import { toast } from '@plataforma/ui/avisos/toast';
import { filaDeConfirmacao } from '@plataforma/ui/confirmacao/confirmar';
import type { StoreDeSelecao } from '@plataforma/ui/dados/selecao';
import type { Origem } from '@modulos/origens/publico/dominio';
import { criarStoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import type { AbaDaSecao } from '@plataforma/ui/layout/abas';
import { ContextoDoLayout } from '@plataforma/ui/layout/layout';
import { ProvedorDasAbas } from '@plataforma/ui/layout/ProvedorDasAbas';
import { violacoesGraves } from '../../../../../tests/suporte/axe';
import {
  classificacaoDeTeste,
  origemDeTeste,
  pct,
  produtoDeTeste,
  regraDeTeste,
  storeCarregada,
} from '../../../../../tests/suporte/entidades';
import type { RegraCadastrada } from '../../dominio/regra';
import { AbaDeOrigens } from './AbaDeOrigens';
import type { DependenciasDaPrecificacao } from './dependencias';
import { ProvedorDaPrecificacao } from './ProvedorDaPrecificacao';
import { TelaDePrecos } from './TelaDePrecos';

type Acao = (...argumentos: unknown[]) => Promise<Result<unknown>>;
const ORIGENS = [origemDeTeste('o1', 'Feira A'), origemDeTeste('o2', 'Loja B')];
const REGRA: RegraCadastrada = {
  ...regraDeTeste('o1', { comissao: pct(10), precosPorCategoria: { c1: 1500 }, precosPorProduto: { p1: 1250 } }),
  id: 'r1',
};

let dependencias: DependenciasDaPrecificacao;
let escolher: ReturnType<typeof vi.fn<(id: string) => void>>;
let irParaSecao: ReturnType<typeof vi.fn<(secao: string) => void>>;

function montar(regras: readonly RegraCadastrada[] = [REGRA], origens: readonly Origem[] = ORIGENS) {
  escolher = vi.fn<(id: string) => void>();
  const origemAtual = Object.assign(criarStoreDeColecao('o1'), { escolher }) as StoreDeSelecao;
  dependencias = {
    listas: {
      regras: storeCarregada(regras),
      origens: storeCarregada(origens),
      produtos: storeCarregada([produtoDeTeste({ id: 'p1', nome: 'Botton', precoCentavos: 1000 })]),
      categorias: storeCarregada([classificacaoDeTeste('c1', 'Bottons')]),
      colecoes: storeCarregada([]),
    },
    origemAtual,
    acoes: {
      criar: vi.fn<Acao>(() => Promise.resolve(sucesso(undefined))),
      atualizar: vi.fn<Acao>(() => Promise.resolve(sucesso(undefined))),
      alternarAtivo: vi.fn<Acao>(() => Promise.resolve(sucesso(undefined))),
      excluir: vi.fn<Acao>(() => Promise.resolve(sucesso(undefined))),
    },
    abrirOrigens: vi.fn<() => void>(),
  };
  irParaSecao = vi.fn<(secao: string) => void>();
  const Promocoes = () => <p>aba de promoções</p>;
  const abas: AbaDaSecao[] = [
    { sub: 'origens', rotulo: 'Preços por Origem', contagem: regras.length, Tela: AbaDeOrigens },
    { sub: 'promocoes', rotulo: 'Promoções e Combos', contagem: 0, Tela: Promocoes },
  ];
  const Moldura = ({ children }: { children: ReactNode }) => (
    <ContextoDoLayout.Provider value={{ cabecalhoOculto: false, definirCabecalhoOculto: () => undefined, irParaSecao }}>
      <ProvedorDaPrecificacao valor={dependencias}>
        <ProvedorDasAbas valor={{ abas, ativa: 'origens', irPara: () => undefined }}>{children}</ProvedorDasAbas>
      </ProvedorDaPrecificacao>
    </ContextoDoLayout.Provider>
  );
  return render(<TelaDePrecos />, { wrapper: Moldura });
}

let avisos: string[];
beforeEach(() => {
  avisos = [];
  for (const tipo of ['success', 'info', 'warning', 'error'] as const)
    vi.spyOn(toast, tipo).mockImplementation((m) => void avisos.push(m));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('TelaDePrecos e a aba de origens', () => {
  it('título, abas com contagem, indicadores e o cartão da regra; sem violações graves', async () => {
    montar();
    expect(screen.getByRole('heading', { name: 'Regras de Preço' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Preços por Origem\s*1$/, pressed: true })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Promoções e Combos\s*0$/, pressed: false })).toBeTruthy();
    expect(screen.getByText('REGRAS CONFIGURADAS')).toBeTruthy();
    expect(screen.getByText('1 sem regra')).toBeTruthy();
    expect(screen.getByText('Origem Ativa no PDV')).toBeTruthy();
    expect(screen.getByText('10%')).toBeTruthy();
    expect(screen.getByText(/Desconto PDV:\s*Nenhum/)).toBeTruthy();
    expect(screen.getByText('R$ 15,00')).toBeTruthy();
    expect(screen.getByText('R$ 12,50')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Nova Regra por Origem/ }).hasAttribute('disabled')).toBe(false);
    expect(await violacoesGraves()).toEqual([]);
  });

  it('pausar, PDV e excluir (com confirmação)', async () => {
    montar();
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Pausar: Feira A' })));
    expect(dependencias.acoes.alternarAtivo).toHaveBeenCalledWith('r1', true);
    expect(avisos).toContain('Regra de "Feira A" pausada.');

    fireEvent.click(screen.getByRole('button', { name: /PDV/ }));
    expect(escolher).toHaveBeenCalledWith('o1');
    expect(irParaSecao).toHaveBeenCalledWith('pdv');

    const pedidos: unknown[] = [];
    vi.spyOn(filaDeConfirmacao, 'pedir').mockImplementation((p) => {
      pedidos.push(p);
      return Promise.resolve(true);
    });
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Excluir: Feira A' })));
    expect(pedidos).toEqual([expect.objectContaining({ message: 'Excluir regra de "Feira A"?' })]);
    expect(dependencias.acoes.excluir).toHaveBeenCalledWith('r1');
    expect(avisos).toContain('Regra excluída.');
  });

  it('todas as origens com regra: o botão do topo fica desligado; sem origens, pede para criar uma', () => {
    montar([REGRA, { ...REGRA, id: 'r2', origemId: 'o2' }]);
    expect(screen.getByRole('button', { name: /Nova Regra por Origem/ }).hasAttribute('disabled')).toBe(true);
    cleanup();
    montar([], []);
    fireEvent.click(screen.getByRole('button', { name: /Criar Regra de Origem/ }));
    expect(avisos).toEqual(['Crie pelo menos uma origem antes de cadastrar regras de preço.']);
    expect(dependencias.abrirOrigens).toHaveBeenCalled();
  });

  it('nova regra: abre o formulário com a 1ª origem sem regra', () => {
    montar();
    fireEvent.click(screen.getByRole('button', { name: /Nova Regra por Origem/ }));
    const dialogo = screen.getByRole('dialog', { name: 'Nova Regra de Preço por Origem' });
    expect((within(dialogo).getByLabelText(/Origem Vinculada/) as HTMLSelectElement).value).toBe('o2');
  });
});
