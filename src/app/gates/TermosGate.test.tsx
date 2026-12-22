// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { RepositorioDeUsuario } from '@plataforma/aplicacao/usuario';
import { erroApp, falha, sucesso } from '@plataforma/dominio/erros';
import { DOCUMENTOS_LEGAIS_ATUAIS } from '@plataforma/dominio/termos';

import { TermosGate } from './TermosGate';

const RELOGIO = { agora: () => new Date('2026-12-17T14:00:00Z') };

describe('TermosGate (F8-T13)', () => {
  it('bloqueia quando há termos pendentes, grava aceites e libera o app', async () => {
    const user = userEvent.setup();
    const salvarAceites = vi.fn<RepositorioDeUsuario['salvarAceites']>(async () => sucesso(undefined));
    const usuario: RepositorioDeUsuario = {
      lerPerfil: async () => sucesso({ uid: 'u1', nome: 'Ana', aceites: [], ultimoContexto: null, versao: 1 }),
      salvarAceites,
      salvarUltimoContexto: async () => sucesso(undefined),
    };

    render(
      <TermosGate uid="u1" usuario={usuario} relogio={RELOGIO} sair={() => undefined}>
        <div>App liberado</div>
      </TermosGate>,
    );

    expect(await screen.findByText('Termos de Uso')).toBeInTheDocument();
    const btn = screen.getByRole('button', { name: 'Aceitar e continuar' });
    expect(btn).toBeDisabled();

    await user.click(screen.getByRole('checkbox'));
    expect(btn).toBeEnabled();
    await user.click(btn);

    expect(await screen.findByText('App liberado')).toBeInTheDocument();
    expect(salvarAceites).toHaveBeenCalledWith(
      'u1',
      expect.arrayContaining([
        expect.objectContaining({ documento: 'termos_uso', versao: '1.0' }),
        expect.objectContaining({ documento: 'politica_privacidade', versao: '1.0' }),
      ]),
    );
  });

  it('libera direto quando a versão vigente já foi aceita e quando a leitura falha offline', async () => {
    const aceitos = DOCUMENTOS_LEGAIS_ATUAIS.map((d) => ({
      documento: d.documento,
      versao: d.versao,
      em: RELOGIO.agora(),
    }));
    const uOk: RepositorioDeUsuario = {
      lerPerfil: async () => sucesso({ uid: 'u1', nome: 'Ana', aceites: aceitos, ultimoContexto: null, versao: 2 }),
      salvarAceites: async () => sucesso(undefined),
      salvarUltimoContexto: async () => sucesso(undefined),
    };
    const { unmount } = render(
      <TermosGate uid="u1" usuario={uOk} relogio={RELOGIO} sair={() => undefined}>
        <div>Conteúdo ok</div>
      </TermosGate>,
    );
    expect(await screen.findByText('Conteúdo ok')).toBeInTheDocument();
    unmount();

    const uOffline: RepositorioDeUsuario = {
      lerPerfil: async () => falha(erroApp('rede.indisponivel')),
      salvarAceites: async () => sucesso(undefined),
      salvarUltimoContexto: async () => sucesso(undefined),
    };
    render(
      <TermosGate uid="u1" usuario={uOffline} relogio={RELOGIO} sair={() => undefined}>
        <div>Conteúdo offline</div>
      </TermosGate>,
    );
    await waitFor(() => expect(screen.getByText('Conteúdo offline')).toBeInTheDocument());
  });
});
