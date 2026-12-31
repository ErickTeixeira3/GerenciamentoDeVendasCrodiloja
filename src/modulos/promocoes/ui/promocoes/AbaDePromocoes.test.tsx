// @vitest-environment jsdom
// A aba de promoções (F5-T06.c; REGRA-18 a REGRA-29; M12): indicadores, cartões descritos pelo domínio, pausar e
// excluir, o formulário que nasce da promoção uma vez só, valida e grava o documento de hoje; sem violações graves.
// Desde a F13-T04, a aba recebe e grava as entidades, com o desconto em centavos ou bp (D-97, B), nos mesmos cenários.
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { sucesso, type Result } from '@plataforma/dominio/erros';
import { toast } from '@plataforma/ui/avisos/toast';
import { filaDeConfirmacao } from '@plataforma/ui/confirmacao/confirmar';
import { violacoesGraves } from '../../../../../tests/suporte/axe';
import {
  classificacaoDeTeste,
  dadosDaPromocao,
  origemDeTeste,
  pct,
  promocaoDeTeste,
  reais,
  storeCarregada,
} from '../../../../../tests/suporte/entidades';
import type { PromocaoCadastrada } from '../../dominio/promocao';
import { AbaDePromocoes } from './AbaDePromocoes';
import type { DependenciasDasPromocoes } from './dependencias';
import { PromocaoFormModal } from './formulario/PromocaoFormModal';
import { ProvedorDasPromocoes } from './ProvedorDasPromocoes';
import { REGISTROS } from '../../../../../tests/suporte/registros';

type Acao = (...argumentos: unknown[]) => Promise<Result<unknown>>;
const PROMO = promocaoDeTeste('pr1', { nome: 'Combo Bottons', desconto: reais(5), origemIds: ['o1'] });
const ORIGENS = [origemDeTeste('o1', 'Feira A'), origemDeTeste('o2', 'Loja B')];
const ALVOS = { categorias: [classificacaoDeTeste('c1', 'Bottons')], colecoes: [], produtos: [] };

let dependencias: DependenciasDasPromocoes;
let avisos: string[];

const montar = (promocoes: readonly PromocaoCadastrada[] = [PROMO]) => {
  dependencias = {
    estrategias: REGISTROS.estrategiasDePromocao,
    listas: {
      promocoes: storeCarregada(promocoes),
      origens: storeCarregada(ORIGENS),
      produtos: storeCarregada([]),
      categorias: storeCarregada(ALVOS.categorias),
      colecoes: storeCarregada([]),
    },
    acoes: {
      criar: vi.fn<Acao>(() => Promise.resolve(sucesso(undefined))),
      atualizar: vi.fn<Acao>(() => Promise.resolve(sucesso(undefined))),
      alternarAtivo: vi.fn<Acao>(() => Promise.resolve(sucesso(undefined))),
      excluir: vi.fn<Acao>(() => Promise.resolve(sucesso(undefined))),
    },
  };
  return render(
    <ProvedorDasPromocoes valor={dependencias}>
      <AbaDePromocoes />
    </ProvedorDasPromocoes>,
  );
};

beforeEach(() => {
  avisos = [];
  for (const tipo of ['success', 'info', 'warning', 'error'] as const)
    vi.spyOn(toast, tipo).mockImplementation((m) => void avisos.push(m));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('AbaDePromocoes', () => {
  it('indicadores e o cartão: alvo, origens, condição, desconto e itens; sem violações graves', async () => {
    montar();
    expect(screen.getByText('PROMOÇÕES CADASTRADAS')).toBeTruthy();
    expect(screen.getByText('1 ativa(s)')).toBeTruthy();
    expect(screen.getByText('Combo Bottons')).toBeTruthy();
    expect(screen.getByText('1 origem(ns)')).toBeTruthy();
    expect(screen.getByText('Bottons')).toBeTruthy();
    expect(await violacoesGraves()).toEqual([]);
  });

  it('vazia: o aviso e "Criar Promoção" abre o formulário novo com o padrão de hoje', () => {
    montar([]);
    expect(screen.getByRole('heading', { name: 'Nenhuma Promoção Criada' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Criar Promoção/ }));
    const dialogo = screen.getByRole('dialog', { name: 'Nova Promoção' });
    expect((within(dialogo).getByLabelText('Quantidade') as HTMLInputElement).value).toBe('3');
    expect((within(dialogo).getByLabelText('Valor do Desconto') as HTMLInputElement).value).toBe('5');
  });

  it('uma promoção de tipo desconhecido diz que não é aplicada (AF-76)', () => {
    montar([promocaoDeTeste('pr9', { nome: 'Nova', modoAplicacao: 'leve3pague2' })]);
    expect(screen.getByText('tipo que esta versão do app não conhece (não é aplicada)')).toBeTruthy();
  });

  it('pausar e excluir (com confirmação)', async () => {
    montar();
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Pausar: Combo Bottons' })));
    expect(dependencias.acoes.alternarAtivo).toHaveBeenCalledWith('pr1', true);
    expect(avisos).toEqual(['Promoção "Combo Bottons" desativada.']);
    vi.spyOn(filaDeConfirmacao, 'pedir').mockImplementation(() => Promise.resolve(true));
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Excluir: Combo Bottons' })));
    expect(dependencias.acoes.excluir).toHaveBeenCalledWith('pr1');
    expect(avisos).toContain('Promoção excluída.');
  });
});

describe('PromocaoFormModal', () => {
  const acoes = () => ({
    criar: vi.fn<Acao>(() => Promise.resolve(sucesso(undefined))),
    atualizar: vi.fn<Acao>(() => Promise.resolve(sucesso(undefined))),
    alternarAtivo: vi.fn<Acao>(() => Promise.resolve(sucesso(undefined))),
    excluir: vi.fn<Acao>(() => Promise.resolve(sucesso(undefined))),
  });
  const elemento = (promocao: PromocaoCadastrada | null, a = acoes(), aoFechar = vi.fn<() => void>()) => (
    <PromocaoFormModal promocao={promocao} origens={ORIGENS} alvos={ALVOS} acoes={a} aoFechar={aoFechar} />
  );

  it('edição: grava o documento de hoje; sem violações graves', async () => {
    const a = acoes();
    const aoFechar = vi.fn<() => void>();
    render(elemento(PROMO, a, aoFechar));
    expect(screen.getByRole('dialog', { name: 'Editar Promoção' })).toBeTruthy();
    expect(await violacoesGraves()).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: '%' }));
    fireEvent.change(screen.getByLabelText('Valor do Desconto'), { target: { value: '10' } });
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: /Salvar Promoção/ })));
    expect(a.atualizar).toHaveBeenCalledWith(
      'pr1',
      dadosDaPromocao({ nome: 'Combo Bottons', desconto: pct(10), origemIds: ['o1'] }),
    );
    expect(avisos).toEqual(['Promoção atualizada!']);
    expect(aoFechar).toHaveBeenCalled();
  });

  it('a edição mantém o modo que esta versão não conhece (AF-76)', async () => {
    const a = acoes();
    render(elemento({ ...PROMO, modoAplicacao: 'leve3pague2' }, a));
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: /Salvar Promoção/ })));
    expect(a.atualizar).toHaveBeenCalledWith('pr1', expect.objectContaining({ modoAplicacao: 'leve3pague2' }));
  });

  it('M12: uma promoção com identidade nova (snapshot) não apaga o que foi digitado', () => {
    const { rerender } = render(elemento(PROMO));
    fireEvent.change(screen.getByLabelText('Nome da Promoção'), { target: { value: 'Outro nome' } });
    rerender(elemento({ ...PROMO }));
    expect((screen.getByLabelText('Nome da Promoção') as HTMLInputElement).value).toBe('Outro nome');
  });

  it('validações de hoje: sem alvo; trocar o alvo limpa a seleção; "Todo o Carrinho" grava sem alvos', async () => {
    const a = acoes();
    render(elemento(null, a));
    fireEvent.change(screen.getByLabelText('Nome da Promoção'), { target: { value: 'Geral' } });
    const enviar = async () =>
      act(async () => void fireEvent.click(screen.getByRole('button', { name: /Criar Promoção/ })));
    await enviar();
    expect(avisos).toEqual(['Selecione pelo menos um item/categoria/coleção alvo!']);
    fireEvent.click(screen.getByLabelText('Bottons'));
    expect(screen.getByText('Selecionados: 1')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Coleções' }));
    expect(screen.getByText('Selecionados: 0')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Todo o Carrinho' }));
    fireEvent.click(screen.getByLabelText('Todas as origens'));
    await enviar();
    expect(avisos.at(-1)).toBe("Selecione pelo menos uma origem ou marque 'Todas as origens'!");
    fireEvent.click(screen.getByLabelText('Loja B'));
    await enviar();
    expect(a.criar).toHaveBeenCalledWith(
      expect.objectContaining({ nome: 'Geral', tipoAlvo: 'geral', alvoIds: [], origemIds: ['o2'], desconto: reais(5) }),
    );
    expect(avisos.at(-1)).toBe('Promoção criada com sucesso!');
  });

  it('não fecha no ESC e recusa desconto percentual acima de 100%', async () => {
    const aoFechar = vi.fn<() => void>();
    const a = acoes();
    render(elemento(PROMO, a, aoFechar));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(aoFechar).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: '%' }));
    fireEvent.change(screen.getByLabelText('Valor do Desconto'), { target: { value: '150' } });
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: /Salvar Promoção/ })));
    expect(avisos).toContain('O desconto percentual não pode ultrapassar 100%!');
    expect(a.atualizar).not.toHaveBeenCalled();
  });
});
