// @vitest-environment jsdom
// Field, SearchInput, CurrencyInput, PercentInput e AdjustmentField (F5-T02.b; DoD-20).
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { violacoesGraves } from '../../../../tests/suporte/axe';
import { AdjustmentField, type TipoDeAjusteV1 } from './AdjustmentField';
import { CurrencyInput } from './CurrencyInput';
import { Field } from './Field';
import { PercentInput } from './PercentInput';
import { SearchInput } from './SearchInput';

afterEach(cleanup);

function Busca() {
  const [valor, setValor] = useState('');
  return <SearchInput valor={valor} aoMudar={setValor} placeholder="Pesquisar por nome do produto..." />;
}

function Dinheiro() {
  const [texto, setTexto] = useState('');
  return (
    <Field rotulo="Preço" obrigatorio ajuda="Em reais" erro={texto ? undefined : 'Obrigatório'}>
      {(controle) => <CurrencyInput {...controle} texto={texto} aoMudar={setTexto} />}
    </Field>
  );
}

function Ajuste({ semMascara = false }: { readonly semMascara?: boolean }) {
  const [tipo, setTipo] = useState<TipoDeAjusteV1>('pct');
  const [texto, setTexto] = useState('');
  return (
    <AdjustmentField
      rotulo="Comissão"
      tipo={tipo}
      texto={texto}
      aoTrocarTipo={(novo) => {
        setTipo(novo);
        setTexto('');
      }}
      aoDigitar={setTexto}
      valorSemMascara={semMascara}
      corAtiva="#16a34a"
      placeholder={{ val: 'Ex: R$ 5,00' }}
    />
  );
}

describe('Field', () => {
  it('liga o rótulo, a ajuda e o erro ao controle', async () => {
    render(<Dinheiro />);
    const campo = screen.getByLabelText(/Preço/);
    expect(campo).toHaveAttribute('aria-required', 'true');
    expect(campo).toHaveAttribute('aria-invalid', 'true');
    expect(campo).toHaveAccessibleDescription('Obrigatório Em reais');
    expect(await violacoesGraves()).toEqual([]);
    fireEvent.change(campo, { target: { value: '1990' } });
    expect(campo).toHaveValue('R$ 19,90');
    expect(campo).not.toHaveAttribute('aria-invalid');
    expect(campo).toHaveAccessibleDescription('Em reais');
  });

  it('sem ajuda nem erro, o controle não tem descrição', () => {
    render(<Field rotulo="Nome">{(controle) => <input {...controle} />}</Field>);
    const campo = screen.getByLabelText('Nome');
    expect(campo).not.toHaveAttribute('aria-describedby');
    expect(campo).not.toHaveAttribute('aria-required');
  });
});

describe('SearchInput', () => {
  it('tem nome pelo placeholder; o X só aparece com texto e limpa', async () => {
    render(<Busca />);
    const campo = screen.getByRole('textbox', { name: 'Pesquisar por nome do produto...' });
    expect(screen.queryByTitle('Limpar busca')).toBeNull();
    fireEvent.change(campo, { target: { value: 'lua' } });
    expect(campo).toHaveValue('lua');
    expect(await violacoesGraves()).toEqual([]);
    fireEvent.click(screen.getByTitle('Limpar busca'));
    expect(campo).toHaveValue('');
    expect(screen.queryByTitle('Limpar busca')).toBeNull();
  });

  it('aceita rótulo próprio e as variantes pequeno, superfície e pílula', () => {
    render(
      <SearchInput
        valor="x"
        aoMudar={vi.fn<(valor: string) => void>()}
        rotulo="Buscar categoria"
        tamanho="pequeno"
        fundo="superficie"
        pilula
      />,
    );
    const campo = screen.getByRole('textbox', { name: 'Buscar categoria' });
    expect(campo.className).toMatch(/pequeno/);
    expect(campo.className).toMatch(/superficie/);
    expect(campo.className).toMatch(/pilula/);
  });
});

describe('CurrencyInput', () => {
  it('mascara como hoje (dígitos ÷ 100) e tem o placeholder de hoje', () => {
    const mudar = vi.fn<(texto: string) => void>();
    render(<CurrencyInput texto="" aoMudar={mudar} aria-label="Preço" />);
    const campo = screen.getByPlaceholderText('R$ 0,00');
    fireEvent.change(campo, { target: { value: '1a2b3' } });
    expect(mudar).toHaveBeenLastCalledWith('R$ 1,23');
    fireEvent.change(campo, { target: { value: 'abc' } });
    expect(mudar).toHaveBeenLastCalledWith('');
  });
});

describe('PercentInput', () => {
  it('é numérico de 0 a 100; com `null`, sem máximo', () => {
    const mudar = vi.fn<(texto: string) => void>();
    render(
      <>
        <PercentInput texto="" aoMudar={mudar} aria-label="Desconto" />
        <PercentInput texto="" aoMudar={mudar} aria-label="Taxa" maximo={null} />
      </>,
    );
    const desconto = screen.getByRole('spinbutton', { name: 'Desconto' });
    expect(desconto).toHaveAttribute('min', '0');
    expect(desconto).toHaveAttribute('max', '100');
    expect(screen.getByRole('spinbutton', { name: 'Taxa' })).not.toHaveAttribute('max');
    fireEvent.change(desconto, { target: { value: '12.5' } });
    expect(mudar).toHaveBeenLastCalledWith('12.5');
  });
});

describe('AdjustmentField', () => {
  it('troca entre percentual e valor (com máscara), sem violação do axe', async () => {
    render(<Ajuste />);
    expect(screen.getByRole('group', { name: 'Comissão' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '%' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Comissão' }), { target: { value: '10' } });
    expect(screen.getByRole('spinbutton', { name: 'Comissão' })).toHaveValue(10);
    expect(await violacoesGraves()).toEqual([]);

    fireEvent.click(screen.getByRole('button', { name: 'R$' }));
    expect(screen.getByRole('button', { name: 'R$' })).toHaveAttribute('aria-pressed', 'true');
    const valor = screen.getByRole('textbox', { name: 'Comissão' });
    expect(valor).toHaveAttribute('placeholder', 'Ex: R$ 5,00');
    fireEvent.change(valor, { target: { value: '500' } });
    expect(valor).toHaveValue('R$ 5,00');
  });

  it('com `valorSemMascara`, o valor é um número sem máximo', () => {
    render(<Ajuste semMascara />);
    fireEvent.click(screen.getByRole('button', { name: 'R$' }));
    expect(screen.getByRole('spinbutton', { name: 'Comissão' })).not.toHaveAttribute('max');
  });
});
