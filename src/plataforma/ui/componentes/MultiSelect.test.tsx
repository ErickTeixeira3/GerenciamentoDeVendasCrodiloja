// @vitest-environment jsdom
// MultiSelect (F5-T02.c; antes `Common/MultiSelectDropdown.jsx`; COMUM-07 a COMUM-12; DoD-20).
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Tag } from 'lucide-react';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { violacoesGraves } from '../../../../tests/suporte/axe';
import { MultiSelect, type OpcaoDeSelecao } from './MultiSelect';

afterEach(cleanup);

const POUCAS: OpcaoDeSelecao[] = [
  { id: 'a', label: 'Bottons', count: 3 },
  { id: 'b', label: 'Chaveiros' },
];
const MUITAS: OpcaoDeSelecao[] = ['Bottons', 'Canecas', 'Chaveiros', 'Ímãs', 'Pôsteres', 'Adesivos'].map(
  (label, i) => ({
    id: `c${String(i)}`,
    label,
  }),
);

function Filtro({ opcoes, inicial = [] }: { readonly opcoes: OpcaoDeSelecao[]; readonly inicial?: string[] }) {
  const [selecionados, setSelecionados] = useState(inicial);
  return (
    <>
      <MultiSelect
        icone={Tag}
        opcoes={opcoes}
        selecionados={selecionados}
        aoMudar={setSelecionados}
        placeholder="Todas as categorias"
        rotuloDeTodos="Todas as categorias"
        singular="categoria"
        plural="categorias"
      />
      <button type="button">fora</button>
    </>
  );
}

const gatilho = () => screen.getAllByRole('button').find((b) => b.hasAttribute('aria-expanded'))!;
const abrir = () => fireEvent.click(gatilho());
const acao = (nome: string) =>
  screen.getAllByRole('button', { name: nome }).find((b) => !b.hasAttribute('aria-expanded'))!;

describe('MultiSelect', () => {
  it('[COMUM-07] o gatilho mostra o placeholder, o nome do item ou "N {plural}" com a contagem', () => {
    const { rerender } = render(<Filtro opcoes={POUCAS} />);
    expect(gatilho()).toHaveTextContent('Todas as categorias');
    rerender(<Filtro opcoes={POUCAS} key="1" inicial={['b']} />);
    expect(gatilho()).toHaveTextContent('Chaveiros');
    rerender(<Filtro opcoes={POUCAS} key="2" inicial={['x']} />);
    expect(gatilho()).toHaveTextContent('1 categoria');
    rerender(<Filtro opcoes={POUCAS} key="3" inicial={['a', 'b']} />);
    expect(gatilho()).toHaveTextContent('2 categorias2');
  });

  it('[COMUM-08, COMUM-12] marca e desmarca pelas caixas; o X limpa; a seta gira; o count é opcional', async () => {
    render(<Filtro opcoes={POUCAS} />);
    abrir();
    expect(gatilho()).toHaveAttribute('aria-expanded', 'true');
    expect(gatilho()).toHaveAttribute('aria-controls');
    const bottons = screen.getByRole('checkbox', { name: /Bottons/ });
    expect(bottons.closest('label')).toHaveTextContent('Bottons3');
    expect(screen.getByRole('checkbox', { name: 'Chaveiros' })).toBeTruthy();
    fireEvent.click(bottons);
    expect(bottons).toBeChecked();
    expect(gatilho()).toHaveTextContent('Bottons');
    expect(await violacoesGraves()).toEqual([]);
    fireEvent.click(screen.getByTitle('Limpar seleção'));
    expect(bottons).not.toBeChecked();
    expect(screen.queryByTitle('Limpar seleção')).toBeNull();
  });

  it('[COMUM-09] o clique fora fecha; o ESC fecha e devolve o foco ao gatilho', () => {
    render(<Filtro opcoes={POUCAS} />);
    abrir();
    fireEvent.mouseDown(screen.getByRole('button', { name: 'fora' }));
    expect(screen.queryByRole('checkbox')).toBeNull();
    abrir();
    fireEvent.mouseDown(screen.getByRole('checkbox', { name: 'Chaveiros' }));
    expect(screen.getByRole('checkbox', { name: 'Chaveiros' })).toBeTruthy();
    act(() => {
      fireEvent.keyDown(window, { key: 'Escape' });
    });
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(document.activeElement).toBe(gatilho());
  });

  it('[COMUM-10] a busca só aparece com mais de 5 opções, recebe o foco e continua ao fechar', () => {
    const { unmount } = render(<Filtro opcoes={POUCAS} />);
    abrir();
    expect(screen.queryByRole('textbox')).toBeNull();
    unmount();

    render(<Filtro opcoes={MUITAS} />);
    abrir();
    const busca = screen.getByRole('textbox', { name: 'Buscar categoria...' });
    expect(document.activeElement).toBe(busca);
    fireEvent.change(busca, { target: { value: 'CHAV' } });
    expect(screen.getAllByRole('checkbox')).toHaveLength(1);
    fireEvent.change(busca, { target: { value: 'zzz' } });
    expect(screen.getByText('Nenhum resultado')).toBeTruthy();
    fireEvent.click(screen.getByTitle('Limpar busca'));
    expect(screen.getAllByRole('checkbox')).toHaveLength(6);
    fireEvent.change(busca, { target: { value: 'ca' } });
    fireEvent.click(gatilho());
    abrir();
    expect(screen.getByRole('textbox', { name: 'Buscar categoria...' })).toHaveValue('ca');
  });

  it('[COMUM-11] o "todos" limpa; "Marcar todas" ignora a busca e se trava com tudo marcado', () => {
    render(<Filtro opcoes={MUITAS} />);
    abrir();
    const todos = acao('Todas as categorias');
    expect(todos).toBeDisabled();
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'chav' } });
    fireEvent.click(screen.getByRole('button', { name: 'Marcar todas' }));
    expect(gatilho()).toHaveTextContent('6 categorias');
    expect(screen.getByRole('button', { name: 'Marcar todas' })).toBeDisabled();
    fireEvent.click(acao('Todas as categorias'));
    expect(gatilho()).toHaveTextContent('Todas as categorias');
  });

  it('usa os textos padrão sem as propriedades de texto', () => {
    render(<MultiSelect opcoes={[]} selecionados={[]} aoMudar={() => undefined} />);
    fireEvent.click(screen.getByRole('button', { name: 'Selecionar...' }));
    expect(screen.getByRole('button', { name: 'Todos' })).toBeDisabled();
    // como antes: sem opções, "Marcar todas" não se trava (nada a marcar)
    expect(screen.getByRole('button', { name: 'Marcar todas' })).toBeEnabled();
    expect(screen.getByText('Nenhum resultado')).toBeTruthy();
  });
});
