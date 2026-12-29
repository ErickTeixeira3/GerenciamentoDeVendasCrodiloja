// @vitest-environment jsdom
// Acessibilidade WCAG 2.2 AA no CI (F9-T07; DoD-20): axe-core em componentes do shell/indicadores e zoom liberado no HTML.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@app/sair', () => ({ sairComAviso: vi.fn<() => Promise<void>>(() => Promise.resolve()) }));

import { ConexaoProvider } from '@app/providers/ConexaoProvider';
import { TemaProvider } from '@app/providers/TemaProvider';
import { Navbar } from '@app/layout/Navbar';
import { IndicadoresDoHistorico } from '@modulos/vendas/publico/ui';
import { ConfirmDialog } from '@plataforma/ui/componentes/ConfirmDialog';
import { violacoesGraves } from '../suporte/axe';
import { origemDeTeste } from '../suporte/entidades';

afterEach(cleanup);

describe('acessibilidade no CI (F9-T07)', () => {
  it('index.html libera o zoom para baixa visão (sem user-scalable=no nem maximum-scale=1)', () => {
    const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
    const viewport = /<meta\s+name="viewport"[^>]*>/i.exec(html)?.[0] ?? '';
    expect(viewport).toContain('width=device-width');
    expect(viewport).not.toContain('user-scalable=no');
    expect(viewport).not.toContain('maximum-scale=1');
  });

  it('Navbar com selos e ConfirmDialog passam sem violações sérias ou críticas do axe', async () => {
    const { container } = render(
      <TemaProvider>
        <ConexaoProvider>
          <div>
            <Navbar
              secaoAtual="pdv"
              irParaSecao={() => undefined}
              secoesVisiveis={['pdv', 'vendas']}
              events={[origemDeTeste('o1', 'Feira')]}
              currentEventId="o1"
              setCurrentEventId={() => undefined}
              onOpenNewEventModal={() => undefined}
              user={{ uid: 'u1', email: 'vendedor@crodiloja.com' }}
              pendentesCount={2}
            />
            <IndicadoresDoHistorico
              indicadores={{ faturamento: 100, semRegra: 120, ticket: 50, pedidos: 2, itens: 4 }}
              lucro={{
                valor: 35,
                calculando: false,
                desatualizado: true,
                cabe: true,
                erro: null,
                calcular: () => undefined,
              }}
            />
            <ConfirmDialog />
          </div>
        </ConexaoProvider>
      </TemaProvider>,
    );

    expect(await violacoesGraves(container)).toEqual([]);
  });
});
