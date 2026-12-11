// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ProvedorDaSessao } from './ProvedorDaSessao';
import { usePode, useSessao } from './useSessao';
import { acessaALojaDaSessao, criarStoreDaSessao, podeNaSessao } from './store';
import { ACOES_DA_PLATAFORMA, montarAcoes, resolverPermissoes } from '../../acesso/acesso';
import { ATOR_SEM_ACESSO } from '../../aplicacao/participacoes';

const CONTA = { uid: 'u1', email: 'u1@teste.local' };
const CONTEXTO = { uid: 'u1', empresaId: 'e1', lojaId: 'l1' };
const ACOES = montarAcoes(ACOES_DA_PLATAFORMA, { 'venda.registrar': { grupo: 'pdv.vender' } });
const GERENTE = { admin: false, permissoes: resolverPermissoes('gerente', {}) };

describe('store da sessão', () => {
  it('guarda conta, contexto e ator; troca o ator sem trocar a sessão', () => {
    const store = criarStoreDaSessao(CONTA, CONTEXTO, ATOR_SEM_ACESSO, ACOES);
    expect(store.getState().contexto).toEqual(CONTEXTO);
    expect(acessaALojaDaSessao(store.getState())).toBe(false);
    expect(podeNaSessao('venda.registrar')(store.getState())).toBe(false);
    store.getState().atualizarAtor(GERENTE);
    expect(acessaALojaDaSessao(store.getState())).toBe(true);
    expect(podeNaSessao('venda.registrar')(store.getState())).toBe(true);
    expect(podeNaSessao('loja.criar')(store.getState())).toBe(false);
  });

  it('recusa abrir a sessão de uma conta para outra', () => {
    expect(() => criarStoreDaSessao({ uid: 'u2', email: null }, CONTEXTO, ATOR_SEM_ACESSO, ACOES)).toThrow('u1');
  });
});

function Tela() {
  const email = useSessao((s) => s.conta.email);
  const vende = usePode('venda.registrar');
  return <p>{`${email} ${vende ? 'vende' : 'não vende'}`}</p>;
}

describe('ProvedorDaSessao', () => {
  it('os componentes leem a sessão e as permissões, e acompanham a troca do ator', () => {
    const store = criarStoreDaSessao(CONTA, CONTEXTO, ATOR_SEM_ACESSO, ACOES);
    render(
      <ProvedorDaSessao store={store}>
        <Tela />
      </ProvedorDaSessao>,
    );
    expect(screen.getByText('u1@teste.local não vende')).toBeTruthy();
    act(() => store.getState().atualizarAtor(GERENTE));
    expect(screen.getByText('u1@teste.local vende')).toBeTruthy();
  });

  it('fora do provedor é erro de programação', () => {
    expect(() => render(<Tela />)).toThrow('fora de um ProvedorDaSessao');
  });
});
