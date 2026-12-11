// @vitest-environment jsdom
// O carrinho do PDV (F5-T03.b1; PDVVEN-05 a PDVVEN-08, PDVVEN-13 a PDVVEN-19, PDVVEN-22; M10; DoD-20): itens, cabeçalho,
// descontos, formas de pagamento, resumo e "Finalizar", e tudo travado enquanto a venda é gravada.
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { violacoesGraves } from '../../../../../../tests/suporte/axe';
import { configDePagamentosDeLegado } from '@modulos/pagamentos/publico/dominio';
import { bp, centavos, type Ajuste } from '@plataforma/dominio/dinheiro';
import { toast } from '@plataforma/ui/avisos/toast';
import { adicionarAoCarrinho, type ItemDoCarrinho, type ProdutoDoCarrinho } from '../../../dominio/checkout/carrinho';
import {
  CAMPO_INICIAL,
  digitarDesconto,
  sincronizarComAutomatico,
  type CampoDeDesconto,
} from '../../../dominio/checkout/campoDeDesconto';
import { calcularCheckoutV1 } from '../../../dominio/checkout/checkoutV1';
import { BlocoDeDescontos } from './BlocoDeDescontos';
import { CarrinhoDaVenda } from './CarrinhoDaVenda';
import { FechamentoDaVenda } from './FechamentoDaVenda';

const c = centavos;
const botton: ProdutoDoCarrinho = {
  produtoId: 'p1',
  nome: 'Botton',
  precoTabelaCentavos: c(1000),
  precoCustoCentavos: c(400),
  categoriaId: null,
  colecaoId: null,
};
const adesivo: ProdutoDoCarrinho = { ...botton, produtoId: 'p2', nome: 'Adesivo', precoTabelaCentavos: c(250) };
const ITENS: readonly ItemDoCarrinho[] = [botton, botton, adesivo].reduce<ItemDoCarrinho[]>(
  (itens, p) => adicionarAoCarrinho(itens, p, null),
  [],
);
const PAGAMENTOS = configDePagamentosDeLegado({ pix: { desconto: { ativo: true, tipo: 'pct', valor: 10 } } });
const DEZ_POR_CENTO: Ajuste = { modo: 'percentual', bp: bp(1000) };

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

interface Opcoes {
  readonly itens?: readonly ItemDoCarrinho[];
  readonly gravando?: boolean;
  readonly descontoDaRegra?: Ajuste | null;
  readonly campoInicial?: CampoDeDesconto;
}

/** O carrinho com o estado do PDV: itens, campo de desconto e forma, como o `PDVView` faz. */
function Carrinho({ itens: iniciais = ITENS, gravando = false, descontoDaRegra = null, campoInicial }: Opcoes) {
  const [itens, setItens] = useState(iniciais);
  const [forma, setForma] = useState('pix');
  const contexto = { origemId: 'o1', regra: null, promocoes: [], pagamentos: PAGAMENTOS, formaId: forma };
  const automatico = calcularCheckoutV1(itens, contexto, CAMPO_INICIAL).automaticoCentavos;
  const [campo, setCampo] = useState(
    () =>
      campoInicial ?? sincronizarComAutomatico(CAMPO_INICIAL, { carrinhoVazio: false, automatico, formaMudou: false }),
  );
  const checkout = calcularCheckoutV1(itens, contexto, campo);
  return (
    <CarrinhoDaVenda
      itens={itens}
      quantidadeTotal={itens.reduce((n, i) => n + i.quantidade, 0)}
      deposito="Estande"
      regraDaOrigem="Feira"
      cabecalhoOculto={false}
      travado={gravando}
      aoAlterarQuantidade={(id, delta) =>
        setItens((atuais) => atuais.map((i) => (i.produtoId === id ? { ...i, quantidade: i.quantidade + delta } : i)))
      }
      aoLimpar={() => setItens([])}
      fechamento={
        <FechamentoDaVenda
          descontos={
            <BlocoDeDescontos
              campo={campo}
              aoMudarCampo={setCampo}
              automatico={automatico}
              descontoDaRegra={descontoDaRegra}
              comDesconto={checkout.descontoCentavos > 0}
              travado={gravando}
            />
          }
          checkout={checkout}
          pagamentos={PAGAMENTOS}
          forma={forma}
          aoEscolherForma={setForma}
          gravando={gravando}
          aoFinalizar={finalizar}
        />
      }
    />
  );
}
const finalizar = vi.fn<() => void>();

describe('CarrinhoDaVenda', () => {
  it('vazio: "Carrinho vazio", sem "Limpar" nem fechamento', async () => {
    const { container } = render(<Carrinho itens={[]} />);
    expect(screen.getByText('Carrinho vazio')).toBeTruthy();
    expect(screen.getByText('Toque nos produtos ao lado para adicionar à venda rápida.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Limpar/ })).toBeNull();
    expect(screen.queryByTitle('Finalizar Venda')).toBeNull();
    expect(await violacoesGraves(container)).toEqual([]);
  });

  it('itens: nome, preço de cada, subtotal da linha, − e +; o cabeçalho com unidades, depósito e regra', async () => {
    const { container } = render(<Carrinho />);
    expect(screen.getByRole('heading', { name: 'Venda Atual' })).toBeTruthy();
    expect(screen.getByText('3')).toBeTruthy();
    expect(screen.getByTitle('Baixa de estoque vinculada ao depósito: Estande').textContent).toBe('Estande');
    expect(screen.getByTitle('Regra de preço ativa para Feira').textContent).toBe('Regra Ativa');
    expect(screen.getByText('R$ 10,00 cada')).toBeTruthy();
    expect(screen.getByText('R$ 20,00')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Pôr mais 1 unidade de "Adesivo"' }));
    expect(screen.getByText('R$ 5,00')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Tirar 1 unidade de "Botton"' }));
    expect(screen.getByText('R$ 10,00', { selector: 'div' })).toBeTruthy();
    expect(await violacoesGraves(container)).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: /Limpar/ }));
    expect(screen.getByText('Carrinho vazio')).toBeTruthy();
  });

  it('forma de pagamento: a escolhida fica marcada, com o desconto dela no botão e no resumo (PDVVEN-12, 18, 19)', () => {
    render(<Carrinho />);
    const pix = screen.getByRole('button', { name: /^Pix/ });
    expect(pix.getAttribute('aria-pressed')).toBe('true');
    expect(pix.textContent).toBe('Pix-10%');
    // Subtotal 22,50; o pix tira 10% (2,25), que o campo mostra enquanto ninguém mexe nele.
    expect(screen.getByText('Subtotal:').nextSibling?.textContent).toBe('R$ 22,50');
    expect(screen.getByText('PIX (10%):').nextSibling?.textContent).toBe('- R$ 2,25');
    expect(screen.getByText('TOTAL A PAGAR:').nextSibling?.textContent).toBe('R$ 20,25');
    fireEvent.click(screen.getByRole('button', { name: /^Dinheiro/ }));
    expect(screen.getByRole('button', { name: /^Dinheiro/ }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.queryByText('PIX (10%):')).toBeNull();
  });

  it('desconto: digitar troca o automático; "⚡ Auto" o restaura; R$/% alterna (PDVVEN-13, 14, 16)', () => {
    render(<Carrinho />);
    const campo = screen.getByLabelText<HTMLInputElement>('Valor do desconto');
    expect(campo.value).toBe('2.25');
    fireEvent.change(campo, { target: { value: '5' } });
    expect(screen.getByText('TOTAL A PAGAR:').nextSibling?.textContent).toBe('R$ 17,50');
    fireEvent.click(screen.getByRole('button', { name: 'R$' }));
    expect(screen.getByRole('button', { name: '%' })).toBeTruthy();
    expect(screen.getByText('TOTAL A PAGAR:').nextSibling?.textContent).toBe('R$ 21,37'); // 5% de 22,50 = 1,125, arredondado para 1,13
    fireEvent.click(screen.getByRole('button', { name: '⚡ Auto (R$ 2,25)' }));
    expect(campo.value).toBe('2.25');
    expect(screen.queryByRole('button', { name: /⚡ Auto/ })).toBeNull();
  });

  it('"⚡ Aplicar" põe o desconto padrão da regra, com aviso (PDVVEN-15)', () => {
    const avisos: string[] = [];
    vi.spyOn(toast, 'info').mockImplementation((m) => void avisos.push(m));
    render(<Carrinho campoInicial={CAMPO_INICIAL} descontoDaRegra={DEZ_POR_CENTO} />);
    fireEvent.click(screen.getByRole('button', { name: '⚡ Aplicar 10%' }));
    expect(avisos).toEqual(['Desconto padrão da regra aplicado!']);
    expect(screen.getByRole('button', { name: '%' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /⚡ Aplicar/ })).toBeNull();
  });

  it('"Finalizar" chama a finalização; gravando, mostra "Gravando..." e trava o carrinho todo (PDVVEN-22, M10)', () => {
    finalizar.mockClear();
    render(<Carrinho />);
    fireEvent.click(screen.getByTitle('Finalizar Venda'));
    expect(finalizar).toHaveBeenCalledTimes(1);
    expect(screen.getByTitle('Finalizar Venda').textContent).toBe('FINALIZAR VENDA');

    cleanup();
    render(<Carrinho gravando campoInicial={digitarDesconto(CAMPO_INICIAL, 1)} descontoDaRegra={DEZ_POR_CENTO} />);
    expect(screen.getByTitle('Finalizar Venda').textContent).toBe('Gravando...');
    const travados = [
      screen.getByTitle('Finalizar Venda'),
      screen.getByRole('button', { name: /Limpar/ }),
      screen.getByRole('button', { name: 'Pôr mais 1 unidade de "Botton"' }),
      screen.getByRole('button', { name: 'Tirar 1 unidade de "Botton"' }),
      screen.getByRole('button', { name: /^Dinheiro/ }),
      screen.getByRole('button', { name: 'R$' }),
      screen.getByRole('button', { name: /⚡ Auto/ }),
      screen.getByLabelText('Valor do desconto'),
    ];
    for (const controle of travados) expect((controle as HTMLButtonElement).disabled).toBe(true);
  });
});
