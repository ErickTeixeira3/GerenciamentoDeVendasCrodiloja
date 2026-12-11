// @vitest-environment jsdom
// O cabeçalho que se esconde ao rolar o catálogo do PDV (F5-T03.a; SHELL-20, PDVCAT-12): as decisões e o hook.
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { MEDIAS } from '@plataforma/config/breakpoints';
import {
  decidirPelaRolagem,
  decidirPelaRoda,
  decidirPeloDedo,
  useAutoOcultarCabecalho,
} from './useAutoOcultarCabecalho';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('decisões', () => {
  it('rolagem: desce mais de 5 px esconde; sobe até o topo mostra; o resto não muda', () => {
    expect(decidirPelaRolagem(20, 10, false)).toBe(true);
    expect(decidirPelaRolagem(20, 10, true)).toBeNull();
    expect(decidirPelaRolagem(14, 10, false)).toBeNull();
    expect(decidirPelaRolagem(4, 30, true)).toBe(false);
    expect(decidirPelaRolagem(40, 60, true)).toBeNull();
    expect(decidirPelaRolagem(4, 30, false)).toBeNull();
  });

  it('dedo: subir mais de 15 px esconde; descer mais de 20 px no topo mostra', () => {
    expect(decidirPeloDedo(-16, 100, false)).toBe(true);
    expect(decidirPeloDedo(-16, 100, true)).toBeNull();
    expect(decidirPeloDedo(-15, 0, false)).toBeNull();
    expect(decidirPeloDedo(21, 5, true)).toBe(false);
    expect(decidirPeloDedo(21, 6, true)).toBeNull();
    expect(decidirPeloDedo(20, 0, true)).toBeNull();
  });

  it('roda: como a rolagem, pelo sentido da roda', () => {
    expect(decidirPelaRoda(6, 50, false)).toBe(true);
    expect(decidirPelaRoda(6, 50, true)).toBeNull();
    expect(decidirPelaRoda(-6, 5, true)).toBe(false);
    expect(decidirPelaRoda(-6, 6, true)).toBeNull();
    expect(decidirPelaRoda(5, 0, false)).toBeNull();
  });
});

function Lista() {
  const [oculto, setOculto] = useState(false);
  const eventos = useAutoOcultarCabecalho(oculto, setOculto);
  return (
    <>
      <output>{oculto ? 'oculto' : 'visível'}</output>
      <div data-testid="lista" {...eventos} />
    </>
  );
}

const celularDeitado = (deitado: boolean) =>
  vi.stubGlobal('matchMedia', (consulta: string) => ({
    matches: deitado && consulta === MEDIAS.celularDeitado,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));

const rolar = (lista: HTMLElement, topo: number) => {
  lista.scrollTop = topo;
  fireEvent.scroll(lista);
};

describe('useAutoOcultarCabecalho', () => {
  it('no celular deitado, a rolagem, o dedo e a roda escondem e mostram', () => {
    celularDeitado(true);
    render(<Lista />);
    const lista = screen.getByTestId('lista');
    const estado = () => screen.getByRole('status').textContent;
    rolar(lista, 40);
    expect(estado()).toBe('oculto');
    rolar(lista, 20);
    expect(estado()).toBe('oculto');
    rolar(lista, 0);
    expect(estado()).toBe('visível');

    fireEvent.touchStart(lista, { touches: [{ clientY: 300 }] });
    fireEvent.touchMove(lista, { touches: [{ clientY: 250 }] });
    expect(estado()).toBe('oculto');
    fireEvent.touchStart(lista, { touches: [{ clientY: 100 }] });
    fireEvent.touchMove(lista, { touches: [{ clientY: 150 }] });
    expect(estado()).toBe('visível');

    fireEvent.wheel(lista, { deltaY: 30 });
    expect(estado()).toBe('oculto');
    fireEvent.wheel(lista, { deltaY: -30 });
    expect(estado()).toBe('visível');
  });

  it('fora do celular deitado, nada esconde', () => {
    celularDeitado(false);
    render(<Lista />);
    const lista = screen.getByTestId('lista');
    rolar(lista, 40);
    fireEvent.wheel(lista, { deltaY: 30 });
    fireEvent.touchStart(lista, { touches: [{ clientY: 300 }] });
    fireEvent.touchMove(lista, { touches: [{ clientY: 100 }] });
    expect(screen.getByRole('status')).toHaveTextContent('visível');
  });
});
