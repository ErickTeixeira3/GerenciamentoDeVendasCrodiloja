// @vitest-environment jsdom
// As abas de uma seção (F5-T05.a): a tela da seção desenha a barra e o conteúdo da ativa; o botão de ação da aba vai
// para o lugar que a seção reservou no cabeçalho.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useAbasDaSecao, useEstadoDaAba, type AbaDaSecao } from './abas';
import { AcaoDaAba, ConteudoDaAba, LugarDaAcao, ProvedorDasAbas } from './ProvedorDasAbas';

afterEach(cleanup);

const Lista = () => (
  <>
    <p>conteúdo da lista</p>
    <AcaoDaAba>
      <button type="button">Novo Produto</button>
    </AcaoDaAba>
  </>
);
function Estoque() {
  const [busca, setBusca] = useEstadoDaAba('busca', '');
  return <input aria-label="busca do estoque" value={busca} onChange={(e) => setBusca(e.target.value)} />;
}
const ABAS: AbaDaSecao[] = [
  { sub: 'lista', rotulo: 'Produtos', contagem: 3, Tela: Lista },
  { sub: 'estoque', rotulo: 'Estoque', Tela: Estoque },
];

function Secao() {
  const { abas, ativa, irPara } = useAbasDaSecao();
  return (
    <>
      <header data-testid="cabecalho">
        {abas.map((a) => (
          <button key={a.sub} type="button" aria-pressed={a.sub === ativa} onClick={() => irPara(a.sub)}>
            {a.contagem === undefined ? a.rotulo : `${a.rotulo} (${a.contagem})`}
          </button>
        ))}
        <LugarDaAcao />
      </header>
      <ConteudoDaAba />
    </>
  );
}

describe('abas da seção', () => {
  it('mostra a aba ativa, com o botão de ação no cabeçalho; a troca vai pelo irPara', async () => {
    const irPara = vi.fn<(sub: string) => void>();
    const { rerender } = render(
      <ProvedorDasAbas valor={{ abas: ABAS, ativa: 'lista', irPara }}>
        <Secao />
      </ProvedorDasAbas>,
    );
    await act(async () => undefined);
    expect(screen.getByText('conteúdo da lista')).toBeTruthy();
    expect(screen.getByTestId('cabecalho').textContent).toContain('Novo Produto');
    fireEvent.click(screen.getByRole('button', { name: 'Estoque' }));
    expect(irPara).toHaveBeenCalledWith('estoque');

    rerender(
      <ProvedorDasAbas valor={{ abas: ABAS, ativa: 'estoque', irPara }}>
        <Secao />
      </ProvedorDasAbas>,
    );
    fireEvent.change(screen.getByLabelText('busca do estoque'), { target: { value: 'tigre' } });
    expect(screen.queryByRole('button', { name: 'Novo Produto' })).toBeNull();

    // A volta à aba anterior e de novo ao estoque: só a ativa fica montada, e a busca volta guardada (como na tela antiga)
    rerender(
      <ProvedorDasAbas valor={{ abas: ABAS, ativa: 'lista', irPara }}>
        <Secao />
      </ProvedorDasAbas>,
    );
    expect(screen.getByRole('button', { name: 'Novo Produto' })).toBeTruthy();
    expect(screen.queryByLabelText('busca do estoque')).toBeNull();
    rerender(
      <ProvedorDasAbas valor={{ abas: ABAS, ativa: 'estoque', irPara }}>
        <Secao />
      </ProvedorDasAbas>,
    );
    expect((screen.getByLabelText('busca do estoque') as HTMLInputElement).value).toBe('tigre');
  });

  it('uma sub desconhecida mostra a 1ª aba; sem o provedor, é erro de montagem', () => {
    render(
      <ProvedorDasAbas valor={{ abas: ABAS, ativa: 'nada', irPara: () => undefined }}>
        <ConteudoDaAba />
      </ProvedorDasAbas>,
    );
    expect(screen.getByText('conteúdo da lista')).toBeTruthy();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Secao />)).toThrow('ProvedorDasAbas');
    vi.restoreAllMocks();
  });

  it('fora de uma seção com abas, a ação não aparece', () => {
    render(
      <AcaoDaAba>
        <button type="button">solto</button>
      </AcaoDaAba>,
    );
    expect(screen.queryByText('solto')).toBeNull();
  });
});
