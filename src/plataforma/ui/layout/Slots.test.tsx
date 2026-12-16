// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { resolverPermissoes } from '../../acesso/acesso';
import { criarRegistro } from '../../registros/registro';
import { montarSlots, type ModuloUiDef } from '../../registros/modulo';
import { ProvedorDaSessao } from '../sessao/ProvedorDaSessao';
import { criarStoreDaSessao } from '../sessao/store';
import { ProvedorDeSlots, Slot, type ComponenteDeSlot } from './Slots';

afterEach(cleanup);

const ItemA: ComponenteDeSlot = ({ dados }) => <span>{`A:${String(dados['texto'])}`}</span>;
const ItemB: ComponenteDeSlot = () => <span>B</span>;

const MODULO_HOST: ModuloUiDef<never, ComponenteDeSlot> = {
  id: 'host',
  secoes: [],
  slots: ['host.area'],
};
const MODULO_PLUGIN: ModuloUiDef<never, ComponenteDeSlot> = {
  id: 'plugin',
  secoes: [],
  contribuicoesDeSlot: [
    { slot: 'host.area', contribuicao: { id: 'p.b', ordem: 20, componente: ItemB, requerRecurso: 'vip' } },
    { slot: 'host.area', contribuicao: { id: 'p.a', ordem: 10, componente: ItemA } },
  ],
};

describe('Slots de UI (F7-T08)', () => {
  it('renderiza contribuições em ordem, filtra por recurso da sessão e recusa slot repetido', () => {
    const slots = montarSlots([MODULO_HOST, MODULO_PLUGIN]);
    const store = criarStoreDaSessao(
      { uid: 'u1', email: 'u1@t.local' },
      { uid: 'u1', empresaId: 'e1', lojaId: 'l1' },
      { admin: false, permissoes: resolverPermissoes('titular', {}) },
      criarRegistro('acoes'),
      { vip: true },
    );

    render(
      <ProvedorDaSessao store={store}>
        <ProvedorDeSlots valor={slots}>
          <Slot nome="host.area" dados={{ texto: 'oi' }} />
        </ProvedorDeSlots>
      </ProvedorDaSessao>,
    );
    expect(screen.getByText('A:oi')).toBeTruthy();
    expect(screen.getByText('B')).toBeTruthy();

    act(() => store.setState({ recursos: { vip: false } }));
    expect(screen.getByText('A:oi')).toBeTruthy();
    expect(screen.queryByText('B')).toBeNull();

    expect(() => montarSlots([MODULO_HOST, { id: 'outro', secoes: [], slots: ['host.area'] }])).toThrow(
      /Slot com nome repetido/,
    );
  });

  it('sem provedor ou fora de sessão não quebra', () => {
    const slots = montarSlots([MODULO_HOST, MODULO_PLUGIN]);
    const { container, rerender } = render(<Slot nome="host.area" dados={{ texto: 'x' }} />);
    expect(container.innerHTML).toBe('');
    rerender(
      <ProvedorDeSlots valor={slots}>
        <Slot nome="host.area" dados={{ texto: 'livre' }} />
      </ProvedorDeSlots>,
    );
    expect(screen.getByText('A:livre')).toBeTruthy();
  });
});
