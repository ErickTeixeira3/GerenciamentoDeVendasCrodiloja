// @vitest-environment jsdom
// Os gates da sessão (F4-T08.a; D-47, D-59), na `plataforma/ui` desde a F14-T02.d.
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

  it('numa lista, qualquer ação basta; em escrita, some com a sessão só de leitura; sem sessão, mostra (F14-T02.d)', () => {
    const soLeitura = criarStoreDaSessao(CONTA, CONTEXTO, GERENTE, ACOES, undefined, { soLeitura: true });
    render(
      <ProvedorDaSessao store={soLeitura}>
        <PermissaoGate acao={['loja.criar', 'venda.registrar']}>
          <p>alguma</p>
        </PermissaoGate>
        <PermissaoGate acao={['loja.criar']}>
          <p>nenhuma</p>
        </PermissaoGate>
        <PermissaoGate acao="venda.registrar" escrita senao={<p>só leitura</p>}>
          <p>vender em escrita</p>
        </PermissaoGate>
      </ProvedorDaSessao>,
    );
    expect(screen.getByText('alguma')).toBeTruthy();
    expect(screen.queryByText('nenhuma')).toBeNull();
    expect(screen.getByText('só leitura')).toBeTruthy();
    expect(screen.queryByText('vender em escrita')).toBeNull();
  });

  it('fora de um ProvedorDaSessao (o teste isolado de uma tela), mostra o conteúdo', () => {
    render(
      <PermissaoGate acao="loja.criar" escrita>
        <p>sem sessão</p>
      </PermissaoGate>,
    );
    expect(screen.getByText('sem sessão')).toBeTruthy();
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
