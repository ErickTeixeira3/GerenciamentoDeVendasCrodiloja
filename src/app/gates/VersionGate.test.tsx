// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ContextoDaConexao } from '../providers/conexao';
import { VersionGate } from './VersionGate';
import type { ConfiguracaoDoSistema, RepositorioDoSistema } from '@plataforma/aplicacao/sistema';

function sistemaFalso() {
  let entregar: (c: ConfiguracaoDoSistema | null) => void = () => {};
  let falhar: (erro: unknown) => void = () => {};
  const sistema: RepositorioDoSistema = {
    ouvir(aoMudar, aoFalhar) {
      entregar = aoMudar;
      falhar = aoFalhar;
      return () => {};
    },
  };
  return { sistema, entregar: (c: ConfiguracaoDoSistema | null) => entregar(c), falhar: (e: unknown) => falhar(e) };
}

function montar(online: boolean, recarregar = vi.fn<() => void>(), versaoDoApp = '1.1.0+abc1234') {
  const falso = sistemaFalso();
  render(
    <ContextoDaConexao value={{ online, relogioDesajustado: false, desvioMs: 0 }}>
      <VersionGate sistema={falso.sistema} versaoDoApp={versaoDoApp} atualizar={recarregar}>
        <div>app</div>
      </VersionGate>
    </ContextoDaConexao>,
  );
  return { ...falso, recarregar };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('VersionGate (F4-T03.d)', () => {
  it('versão menor que a mínima, com rede: bloqueia, e "Atualizar agora" recarrega', () => {
    const { entregar, recarregar } = montar(true);
    expect(screen.getByText('app')).toBeTruthy();
    act(() => entregar({ versaoMinimaApp: '1.2.0' }));
    expect(screen.queryByText('app')).toBeNull();
    expect(screen.getByRole('alert').textContent).toContain('(1.1.0+abc1234) é anterior à mínima (1.2.0)');
    act(() => screen.getByText('Atualizar agora').click());
    expect(recarregar).toHaveBeenCalledTimes(1);
  });

  it('versão igual à mínima, documento ausente ou sem rede: libera', () => {
    const comRede = montar(true);
    act(() => comRede.entregar({ versaoMinimaApp: '1.1.0' }));
    expect(screen.getByText('app')).toBeTruthy();
    act(() => comRede.entregar(null));
    expect(screen.getByText('app')).toBeTruthy();
    cleanup();
    const semRede = montar(false);
    act(() => semRede.entregar({ versaoMinimaApp: '9.0.0' }));
    expect(screen.getByText('app')).toBeTruthy();
  });

  // F11-T09 (AF-13, D-86): com a versão da release no build (`2.0.1+<commit>`, com `.mod` no build local).
  it('com a versão da release: a mínima maior bloqueia com "Atualizar agora"; a menor ou igual abre', () => {
    const { entregar, recarregar } = montar(true, undefined, '2.0.1+5c974ac.mod');
    act(() => entregar({ versaoMinimaApp: '2.0.2' }));
    expect(screen.queryByText('app')).toBeNull();
    expect(screen.getByRole('alert').textContent).toContain('(2.0.1+5c974ac.mod) é anterior à mínima (2.0.2)');
    act(() => screen.getByText('Atualizar agora').click());
    expect(recarregar).toHaveBeenCalledTimes(1);
    act(() => entregar({ versaoMinimaApp: '2.0.1' }));
    expect(screen.getByText('app')).toBeTruthy();
    act(() => entregar({ versaoMinimaApp: '2.0.0' }));
    expect(screen.getByText('app')).toBeTruthy();
    act(() => entregar({ versaoMinimaApp: '1.9.9' }));
    expect(screen.getByText('app')).toBeTruthy();
  });

  it('"Atualizar agora" mostra o andamento e não é pedido duas vezes (F15-T05.d, AF-64)', () => {
    const { entregar, recarregar } = montar(true);
    act(() => entregar({ versaoMinimaApp: '1.2.0' }));
    act(() => screen.getByRole('button', { name: 'Atualizar agora' }).click());
    const andamento = screen.getByRole<HTMLButtonElement>('button', { name: 'Atualizando...' });
    expect(andamento.disabled).toBe(true);
    act(() => andamento.click());
    expect(recarregar).toHaveBeenCalledTimes(1);
  });

  it('erro na leitura: libera e avisa no console', () => {
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { entregar, falhar } = montar(true);
    act(() => entregar({ versaoMinimaApp: '9.0.0' }));
    expect(screen.queryByText('app')).toBeNull();
    act(() => falhar(new Error('sem permissão')));
    expect(screen.getByText('app')).toBeTruthy();
    expect(aviso).toHaveBeenCalledTimes(1);
  });
});
