// @vitest-environment jsdom
// O "N de M" de um cadastro com limite (F14-T03.c; plano §4.6, passos 1 e 5): sem limite ou sem sessão, nada muda; com
// limite, a linha de cada recurso, o aviso de limite atingido e, sem conexão, o aviso e o salvar desligado.
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { Limites, NomeDoLimite } from '../../assinatura/assinatura';
import { ACOES_DA_PLATAFORMA, montarAcoes } from '../../acesso/acesso';
import { ATOR_SEM_ACESSO } from '../../aplicacao/participacoes';
import { ProvedorDaSessao } from './ProvedorDaSessao';
import { criarStoreDaSessao } from './store';
import { useLimitesDoCadastro } from './useLimitesDoCadastro';
import { UsoDoPlano } from './UsoDoPlano';

const CONTA = { uid: 'u1', email: 'u1@teste.local' };
const CONTEXTO = { uid: 'u1', empresaId: 'e1', lojaId: 'l1' };
const ACOES = montarAcoes(ACOES_DA_PLATAFORMA);

function Formulario({
  recursos,
  acrescimo,
}: {
  readonly recursos: readonly NomeDoLimite[];
  readonly acrescimo?: number;
}) {
  const limites = useLimitesDoCadastro(recursos, acrescimo);
  return (
    <form>
      <UsoDoPlano limites={limites} />
      <button type="submit" disabled={!limites.podeSalvar}>
        Salvar
      </button>
    </form>
  );
}

function comSessao(limites: Limites, recursos: readonly NomeDoLimite[], acrescimo?: number) {
  const store = criarStoreDaSessao(CONTA, CONTEXTO, ATOR_SEM_ACESSO, ACOES, {}, { limites });
  render(
    <ProvedorDaSessao store={store}>
      <Formulario recursos={recursos} {...(acrescimo === undefined ? {} : { acrescimo })} />
    </ProvedorDaSessao>,
  );
  return store;
}

function ficarSemConexao(online: boolean) {
  Object.defineProperty(navigator, 'onLine', { value: online, configurable: true });
  act(() => {
    window.dispatchEvent(new Event(online ? 'online' : 'offline'));
  });
}

afterEach(() => {
  cleanup();
  ficarSemConexao(true);
});

describe('UsoDoPlano e useLimitesDoCadastro', () => {
  it('sem a sessão montada ou sem limite no plano (interno), não mostra nada e salva', () => {
    const { unmount } = render(<Formulario recursos={['produtos']} />);
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeEnabled();
    expect(screen.queryByText(/plano/)).toBeNull();
    unmount();
    comSessao({ produtos: null, fotos: null }, ['produtos', 'fotos']);
    expect(screen.queryByText(/plano/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeEnabled();
  });

  it('com limite: o limite antes de o uso chegar, depois "N de M", e o limite atingido desliga o salvar', () => {
    const store = comSessao({ produtos: 5, fotos: null }, ['produtos', 'fotos']);
    expect(screen.getByText('Limite do plano: 5 produtos')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeEnabled();
    act(() => store.getState().receberUso({ produtos: 4, fotos: 2 }));
    expect(screen.getByText('4 de 5 produtos do plano')).toBeInTheDocument();
    expect(screen.queryByText(/fotos/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeEnabled();
    act(() => store.getState().receberUso({ produtos: 5 }));
    expect(screen.getByText('Limite do plano atingido: 5 de 5 produtos')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeDisabled();
  });

  it('o acréscimo conta: dois membros a mais não cabem em 1 de 2', () => {
    const store = comSessao({ membros: 2 }, ['membros'], 2);
    act(() => store.getState().receberUso({ membros: 1 }));
    expect(screen.getByText('Limite do plano atingido: 1 de 2 membros')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeDisabled();
  });

  it('com limite e sem conexão, avisa e não salva; com a conexão de volta, salva', () => {
    const store = comSessao({ depositos: 3 }, ['depositos']);
    act(() => store.getState().receberUso({ depositos: 1 }));
    ficarSemConexao(false);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Sem conexão: este cadastro conta no limite do plano e só pode ser salvo com conexão.',
    );
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeDisabled();
    ficarSemConexao(true);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('1 de 3 depósitos do plano')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeEnabled();
  });

  it('sem limite, a falta de conexão não muda nada (o cadastro segue sem rede, como hoje)', () => {
    comSessao({ lojas: null }, ['lojas']);
    ficarSemConexao(false);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeEnabled();
  });
});
