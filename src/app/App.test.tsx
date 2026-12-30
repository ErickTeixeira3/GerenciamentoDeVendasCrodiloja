// @vitest-environment jsdom
// As falhas que nenhuma seção contém (F15-T05.d; AF-67, SHELL-32, F8-T08): o erro do shell e o da tela do convite
// mostram o aviso com "Tentar de novo" e vão para o `ErrosApp`.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TemaProvider } from './providers/TemaProvider';
import type { RegistradorDeErros } from '@plataforma/aplicacao/registradorDeErros';

const falsos = vi.hoisted(() => ({ quebrar: true, registrar: null as unknown }));
const registrar = vi.fn<RegistradorDeErros['registrar']>(async () => undefined);
falsos.registrar = registrar;

vi.mock('./autenticacao.firebase', () => ({
  autenticacao: () => ({
    observarConta: (aoMudar: (conta: unknown) => void) => {
      aoMudar({ uid: 'u1', email: 'u1@teste.local' });
      return () => undefined;
    },
  }),
}));
vi.mock('./composicao.firebase', () => ({ composicaoDoApp: () => ({ errosApp: { registrar: falsos.registrar } }) }));
vi.mock('./AppDaConta', () => ({
  AppDaConta: () => {
    if (falsos.quebrar) throw new Error('shell quebrado');
    return <p>app aberto</p>;
  },
}));
vi.mock('./TelaDeConviteRota', () => ({
  TelaDeConviteRota: () => {
    throw new Error('convite quebrado');
  },
}));

const { default: App } = await import('./App');

const abrir = (caminho: string) =>
  render(
    <MemoryRouter initialEntries={[caminho]}>
      <TemaProvider>
        <App />
      </TemaProvider>
    </MemoryRouter>,
  );

beforeEach(() => {
  falsos.quebrar = true;
  registrar.mockClear();
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('App: falhas fora das seções (F15-T05.d, AF-67)', () => {
  it('o erro do shell mostra o aviso, vai para o ErrosApp, e "Tentar de novo" monta o app outra vez', async () => {
    abrir('/e/crodiloja/l/principal/pdv');
    const tentar = await screen.findByRole('button', { name: 'Tentar de novo' });
    await vi.waitFor(() => expect(registrar).toHaveBeenCalledOnce());
    expect(registrar.mock.calls[0]).toMatchObject([{ message: 'shell quebrado' }, { contexto: { secao: 'app' } }]);
    falsos.quebrar = false;
    act(() => {
      fireEvent.click(tentar);
    });
    expect(await screen.findByText('app aberto')).toBeTruthy();
  });

  it('o erro da tela do convite também mostra o aviso e vai para o ErrosApp', async () => {
    abrir('/convite/crodiloja/c1');
    expect(await screen.findByRole('alert')).toBeTruthy();
    await vi.waitFor(() => expect(registrar).toHaveBeenCalledOnce());
    expect(registrar.mock.calls[0]).toMatchObject([
      { message: 'convite quebrado' },
      { contexto: { secao: 'convite' } },
    ]);
  });
});
