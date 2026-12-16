// @vitest-environment jsdom
// Modal de origens (F5-T07; ORIG-01 a ORIG-06; DoD-20): o comportamento do EventosModal de antes, com as ações por
// uma porta em memória e o rascunho na store da sessão.
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { violacoesGraves } from '../../../../tests/suporte/axe';
import { erroApp, falha, sucesso, type Result } from '@plataforma/dominio/erros';
import { toast } from '@plataforma/ui/avisos/toast';
import { ConfirmDialog } from '@plataforma/ui/componentes/ConfirmDialog';
import type { AcoesDasOrigens } from '../aplicacao/acoes';
import type { DepositoDaLista, OrigemDaLista } from './listas';
import { OrigensModal } from './OrigensModal';
import { criarRascunhoDasOrigens, type StoreDoRascunhoDasOrigens } from './rascunho';

const ORIGENS: OrigemDaLista[] = [
  { id: 'o2', nome: 'beta', depositoId: null },
  { id: 'o1', nome: 'Alfa', depositoId: 'd1' },
  { id: 'o3', nome: 'Évora', depositoId: null },
];
const DEPOSITOS: DepositoDaLista[] = [
  { id: 'd1', nome: 'Feira', padrao: false },
  { id: 'd2', nome: 'Loja', padrao: true },
];

const ok = <T,>(valor: T) => Promise.resolve(sucesso(valor) as Result<T>);

function criarAcoes() {
  return {
    criar: vi.fn<AcoesDasOrigens['criar']>(() => ok({ id: 'nova' })),
    atualizar: vi.fn<AcoesDasOrigens['atualizar']>(() => ok(undefined)),
    definirDeposito: vi.fn<AcoesDasOrigens['definirDeposito']>(() => ok(undefined)),
    excluir: vi.fn<AcoesDasOrigens['excluir']>(() => ok(undefined)),
  };
}

let acoes: ReturnType<typeof criarAcoes>;
let rascunho: StoreDoRascunhoDasOrigens;
let escolhidas: string[];
let sucessos: string[];
let erros: string[];

beforeEach(() => {
  acoes = criarAcoes();
  rascunho = criarRascunhoDasOrigens();
  escolhidas = [];
  sucessos = [];
  erros = [];
  vi.spyOn(toast, 'success').mockImplementation((m) => void sucessos.push(m));
  vi.spyOn(toast, 'error').mockImplementation((m) => void erros.push(m));
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function Tela({
  origens = ORIGENS,
  depositos = DEPOSITOS,
  inicial = 'o1',
}: {
  readonly origens?: readonly OrigemDaLista[];
  readonly depositos?: readonly DepositoDaLista[];
  readonly inicial?: string;
}) {
  const [aberto, setAberto] = useState(true);
  const [atual, setAtual] = useState(inicial);
  return (
    <>
      <button type="button" onClick={() => setAberto(true)}>
        Adicionar nova origem
      </button>
      <OrigensModal
        aberto={aberto}
        aoFechar={() => setAberto(false)}
        origens={origens}
        depositos={depositos}
        origemAtual={atual}
        escolherOrigem={(id) => {
          escolhidas.push(id);
          setAtual(id);
        }}
        acoes={acoes}
        rascunho={rascunho}
      />
      <ConfirmDialog />
    </>
  );
}

const dialogo = () => screen.getByRole('dialog', { name: 'Gerenciar Origens / Feiras' });
const campoDoNome = () => screen.getByLabelText('Criar Nova Origem');
const linhaDe = (nome: string): HTMLElement =>
  screen.getByRole('button', { name: nome }).closest<HTMLElement>('[role="presentation"]')!;
const nomesNaLista = () => screen.getAllByRole('button', { name: /^(Alfa|beta|Évora)$/ }).map((b) => b.textContent);

describe('OrigensModal', () => {
  it('[ORIG-01] cria com o depósito, escolhe a nova, avisa, limpa o formulário e continua aberto', async () => {
    render(<Tela />);
    expect(await violacoesGraves()).toEqual([]);
    expect(screen.getByRole('option', { name: 'Loja (Padrão)' })).toBeTruthy();
    fireEvent.change(campoDoNome(), { target: { value: '  Gama  ' } });
    fireEvent.change(screen.getByLabelText('Depósito de estoque:'), { target: { value: 'd1' } });
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Criar' })));
    expect(acoes.criar).toHaveBeenCalledWith('Gama', 'd1');
    expect(escolhidas).toEqual(['nova']);
    expect(sucessos).toEqual(['Origem "Gama" criada com sucesso!']);
    expect(campoDoNome()).toHaveValue('');
    expect(screen.getByLabelText('Depósito de estoque:')).toHaveValue('');
    expect(dialogo()).toBeTruthy();
  });

  it('[ORIG-01] nome em branco não cria; sem depósitos, o select some; erro vira aviso e mantém o texto', async () => {
    acoes.criar.mockImplementation(() => Promise.resolve(falha(erroApp('rede.indisponivel'))));
    render(<Tela depositos={[]} />);
    expect(screen.queryByLabelText('Depósito de estoque:')).toBeNull();
    fireEvent.change(campoDoNome(), { target: { value: '   ' } });
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Criar' })));
    expect(acoes.criar).not.toHaveBeenCalled();
    fireEvent.change(campoDoNome(), { target: { value: 'Gama' } });
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Criar' })));
    expect(acoes.criar).toHaveBeenCalledWith('Gama', null);
    expect(erros).toEqual(['Erro ao cadastrar origem: Falha de conexão. Verifique sua internet.']);
    expect(escolhidas).toEqual([]);
    expect(campoDoNome()).toHaveValue('Gama');
  });

  it('[ORIG-02] lista A-Z com a atual marcada; clicar escolhe e fecha; vazia mostra o aviso', () => {
    const { unmount } = render(<Tela />);
    expect(nomesNaLista()).toEqual(['Alfa', 'beta', 'Évora']);
    expect(screen.getByRole('button', { name: 'Alfa' })).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('button', { name: 'beta' })).not.toHaveAttribute('aria-current');
    fireEvent.click(linhaDe('beta'));
    expect(escolhidas).toEqual(['o2']);
    expect(screen.queryByRole('dialog')).toBeNull();
    unmount();
    render(<Tela origens={[]} inicial="" />);
    expect(screen.getByText('Nenhuma origem criada ainda.')).toBeTruthy();
  });

  it('[ORIG-03] o depósito da linha grava na hora, sem escolher a origem; vazio = padrão', async () => {
    render(<Tela />);
    const select = screen.getByLabelText('Depósito de "beta"');
    expect(screen.getByLabelText('Depósito de "Alfa"')).toHaveValue('d1');
    await act(async () => {
      fireEvent.click(select);
      fireEvent.change(select, { target: { value: 'd2' } });
    });
    expect(acoes.definirDeposito).toHaveBeenCalledWith('o2', 'd2');
    expect(sucessos).toEqual(['Depósito de "beta" atualizado!']);
    await act(async () => fireEvent.change(screen.getByLabelText('Depósito de "Alfa"'), { target: { value: '' } }));
    expect(acoes.definirDeposito).toHaveBeenLastCalledWith('o1', null);
    expect(escolhidas).toEqual([]);
    expect(dialogo()).toBeTruthy();
  });

  it('[ORIG-04] renomeia com ✓ (nome vazio é ignorado) e cancela com X', async () => {
    render(<Tela />);
    fireEvent.click(within(linhaDe('beta')).getByTitle('Renomear origem'));
    const campo = screen.getByLabelText('Novo nome de "beta"');
    expect(campo).toHaveValue('beta');
    expect(campo).toHaveFocus();
    expect(escolhidas).toEqual([]);
    fireEvent.change(campo, { target: { value: '  ' } });
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Salvar nome' })));
    expect(acoes.atualizar).not.toHaveBeenCalled();
    fireEvent.change(campo, { target: { value: ' Beta Nova ' } });
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Salvar nome' })));
    expect(acoes.atualizar).toHaveBeenCalledWith('o2', 'Beta Nova');
    expect(sucessos).toEqual(['Origem atualizada!']);
    expect(screen.queryByLabelText('Novo nome de "beta"')).toBeNull();

    fireEvent.click(within(linhaDe('Évora')).getByTitle('Renomear origem'));
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar renomeação' }));
    expect(screen.queryByLabelText('Novo nome de "Évora"')).toBeNull();
    expect(escolhidas).toEqual([]);
    expect(dialogo()).toBeTruthy();
  });

  it('[ORIG-05] exclui com confirmação; a atual excluída dá lugar à 1ª que sobra', async () => {
    render(<Tela inicial="o2" />);
    fireEvent.click(within(linhaDe('Évora')).getByTitle('Excluir origem'));
    const confirmacao = screen.getByRole('dialog', { name: 'Excluir Origem' });
    expect(confirmacao).toHaveAccessibleDescription('Tem certeza que deseja excluir a origem "Évora"?');
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Cancelar' })));
    expect(acoes.excluir).not.toHaveBeenCalled();

    fireEvent.click(within(linhaDe('Évora')).getByTitle('Excluir origem'));
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Sim, excluir' })));
    expect(acoes.excluir).toHaveBeenCalledWith('o3');
    expect(escolhidas).toEqual([]);
    expect(sucessos).toEqual(['Origem "Évora" excluída.']);

    fireEvent.click(within(linhaDe('beta')).getByTitle('Excluir origem'));
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Sim, excluir' })));
    expect(escolhidas).toEqual(['o1']);
  });

  it('[ORIG-05] erro ao excluir vira aviso e não troca a atual; sem outra origem, a atual fica vazia', async () => {
    acoes.excluir.mockImplementationOnce(() => Promise.resolve(falha(erroApp('acesso.negado'))));
    render(<Tela origens={[ORIGENS[0]!]} inicial="o2" />);
    fireEvent.click(screen.getByTitle('Excluir origem'));
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Sim, excluir' })));
    expect(erros).toEqual([
      'Erro ao excluir origem: Sem permissão para esta operação. Se continuar, fale com o administrador.',
    ]);
    expect(escolhidas).toEqual([]);
    fireEvent.click(screen.getByTitle('Excluir origem'));
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Sim, excluir' })));
    expect(escolhidas).toEqual(['']);
  });

  it('[ORIG-06] o que foi digitado continua ao fechar (X ou ESC) e abrir de novo; o fundo não fecha', () => {
    render(<Tela />);
    fireEvent.change(campoDoNome(), { target: { value: 'Rascunho' } });
    fireEvent.change(screen.getByLabelText('Depósito de estoque:'), { target: { value: 'd2' } });
    fireEvent.click(within(linhaDe('beta')).getByTitle('Renomear origem'));
    fireEvent.change(screen.getByLabelText('Novo nome de "beta"'), { target: { value: 'beta 2' } });
    fireEvent.click(dialogo().parentElement!);
    expect(dialogo()).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar nova origem' }));
    expect(campoDoNome()).toHaveValue('Rascunho');
    expect(screen.getByLabelText('Depósito de estoque:')).toHaveValue('d2');
    expect(screen.getByLabelText('Novo nome de "beta"')).toHaveValue('beta 2');
    act(() => fireEvent.keyDown(window, { key: 'Escape' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar nova origem' }));
    expect(campoDoNome()).toHaveValue('Rascunho');
  });

  it('F7-T10: nome duplicado ao criar ou renomear origem emite aviso sem bloquear', async () => {
    const warnings: string[] = [];
    vi.spyOn(toast, 'warning').mockImplementation((m) => void warnings.push(m));
    render(<Tela />);
    fireEvent.change(campoDoNome(), { target: { value: ' evora ' } });
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Criar' })));
    expect(warnings).toContain('Já existe uma origem chamada "evora".');
    expect(acoes.criar).toHaveBeenCalledWith('evora', null);

    fireEvent.click(within(linhaDe('beta')).getByTitle('Renomear origem'));
    fireEvent.change(screen.getByLabelText('Novo nome de "beta"'), { target: { value: 'Alfa' } });
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Salvar nome' })));
    expect(warnings).toContain('Já existe uma origem chamada "Alfa".');
    expect(acoes.atualizar).toHaveBeenCalledWith('o2', 'Alfa');
  });
});
