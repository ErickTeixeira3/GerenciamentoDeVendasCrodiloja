// @vitest-environment jsdom
// Os provedores das telas no shell (F14-T02.e; D-73, AF-29): o `AppShell` envolve as seções com os do registro, e um
// módulo novo entra registrando o seu, sem editar o shell. As telas de verdade, com a sessão, ficam com o E2E e com o
// teste do `EmpresaLojaGate`, que monta o app inteiro.
import { render, screen } from '@testing-library/react';
import { createContext, useContext } from 'react';
import { describe, expect, it } from 'vitest';

import { criarRegistro } from '@plataforma/registros/registro';

import { ComProvedoresDoShell, type ContextoDoShell, type ProvedorDoShell } from './provedoresDoShell';
import { montarProvedoresDoShell, PROVEDORES_DO_SHELL } from './registroDosProvedores';

const Camadas = createContext<readonly string[]>([]);

/** Um provedor de teste que acrescenta o nome dele às camadas de fora e lê o contexto do shell. */
const camada = (nome: string): ProvedorDoShell => ({
  Provedor: function Camada({ contexto, children }) {
    const fora = useContext(Camadas);
    return <Camadas.Provider value={[...fora, `${nome}:${contexto.onde.lojaId}`]}>{children}</Camadas.Provider>;
  },
});

function Leitor() {
  return <p>{useContext(Camadas).join(' > ')}</p>;
}

const CONTEXTO = { onde: { empresaId: 'e1', lojaId: 'l1' } } as unknown as ContextoDoShell;

describe('provedores do shell (F14-T02.e)', () => {
  it('os do app são os dos módulos de hoje, na ordem em que envolviam as telas, e ficam congelados', () => {
    expect(PROVEDORES_DO_SHELL.chaves()).toEqual([
      'vendas.pdv',
      'vendas.historico',
      'precos',
      'produtos',
      'equipe',
      'empresa',
      'admin',
    ]);
    expect(PROVEDORES_DO_SHELL.congelado).toBe(true);
  });

  it('um módulo novo registra o seu antes de congelar, sem editar o shell', () => {
    const provedores = montarProvedoresDoShell((r) => r.registrar('exemplo', camada('exemplo')));
    expect(provedores.chaves().at(-1)).toBe('exemplo');
    expect(() => provedores.registrar('tarde', camada('tarde'))).toThrow('congelado');
  });

  it('envolve o conteúdo com o contexto do shell, o primeiro registrado por fora', () => {
    const provedores = criarRegistro<ProvedorDoShell>('teste')
      .registrar('a', camada('a'))
      .registrar('b', camada('b'))
      .congelar();
    render(
      <ComProvedoresDoShell provedores={provedores} contexto={CONTEXTO}>
        <Leitor />
      </ComProvedoresDoShell>,
    );
    expect(screen.getByText('a:l1 > b:l1')).toBeTruthy();
  });
});
