// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PermissaoGate } from './PermissaoGate';
import { RecursoGate } from './RecursoGate';
import { ACOES_DA_PLATAFORMA, montarAcoes, resolverPermissoes } from '@plataforma/acesso/acesso';
import { ATOR_SEM_ACESSO } from '@plataforma/aplicacao/participacoes';
import { ProvedorDaSessao } from '@plataforma/ui/sessao/ProvedorDaSessao';
import { criarStoreDaSessao, temRecursoNaSessao } from '@plataforma/ui/sessao/store';

const CONTA = { uid: 'u1', email: 'u1@teste.local' };
const CONTEXTO = { uid: 'u1', empresaId: 'e1', lojaId: 'l1' };
const ACOES = montarAcoes(ACOES_DA_PLATAFORMA, { 'venda.registrar': { grupo: 'pdv.vender' } });
const GERENTE = { admin: false, permissoes: resolverPermissoes('gerente', {}) };

describe('PermissaoGate', () => {
  it('mostra o conteúdo só com a permissão, e acompanha a troca do ator', () => {
    const store = criarStoreDaSessao(CONTA, CONTEXTO, ATOR_SEM_ACESSO, ACOES);
    render(
      <ProvedorDaSessao store={store}>
        <PermissaoGate acao="venda.registrar" senao={<p>sem permissão</p>}>
          <p>vender</p>
        </PermissaoGate>
        <PermissaoGate acao="loja.criar">
          <p>criar loja</p>
        </PermissaoGate>
      </ProvedorDaSessao>,
    );
    expect(screen.getByText('sem permissão')).toBeTruthy();
    act(() => store.getState().atualizarAtor(GERENTE));
    expect(screen.getByText('vender')).toBeTruthy();
    expect(screen.queryByText('sem permissão')).toBeNull();
    expect(screen.queryByText('criar loja')).toBeNull();
  });
});

describe('RecursoGate', () => {
  it('o plano interno não liga nenhum recurso ainda; recurso ligado aparece, não citado fica desligado', () => {
    const interno = criarStoreDaSessao(CONTA, CONTEXTO, GERENTE, ACOES);
    expect(temRecursoNaSessao('fotos')(interno.getState())).toBe(false);
    const comFotos = criarStoreDaSessao(CONTA, CONTEXTO, GERENTE, ACOES, { fotos: true, lotes: false });
    render(
      <ProvedorDaSessao store={comFotos}>
        <RecursoGate recurso="fotos">
          <p>fotos</p>
        </RecursoGate>
        <RecursoGate recurso="lotes" senao={<p>sem lotes</p>}>
          <p>lotes</p>
        </RecursoGate>
        <RecursoGate recurso="validade">
          <p>validade</p>
        </RecursoGate>
      </ProvedorDaSessao>,
    );
    expect(screen.getByText('fotos')).toBeTruthy();
    expect(screen.getByText('sem lotes')).toBeTruthy();
    expect(screen.queryByText('validade')).toBeNull();
  });
});
