// @vitest-environment jsdom
// O carrinho do PDV (F5-T03.b1, F7-T02; PDVVEN-05 a PDVVEN-08, PDVVEN-13 a PDVVEN-19, PDVVEN-22; M6, M10; DoD-20):
// itens, cabeçalho, descontos em cascata com interruptores e manual somado, formas, resumo e "Finalizar".
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { violacoesGraves } from '../../../../../../tests/suporte/axe';
import { configDeTeste, pct } from '../../../../../../tests/suporte/entidades';
import type { RegraDePreco } from '@modulos/precificacao/publico/dominio';
import { bp, bpDePercentual, centavos, centavosDeReais, ZERO, type Ajuste } from '@plataforma/dominio/dinheiro';
import { adicionarAoCarrinho, type ItemDoCarrinho, type ProdutoDoCarrinho } from '../../../dominio/checkout/carrinho';
import { calcularCheckoutV2 } from '../../../dominio/checkout/checkoutV2';
import { BlocoDeDescontos } from './BlocoDeDescontos';
import { CarrinhoDaVenda } from './CarrinhoDaVenda';
import { FechamentoDaVenda } from './FechamentoDaVenda';
import { REGISTROS, REGISTROS_DO_CHECKOUT } from '../../../../../../tests/suporte/registros';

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
  (itens, p) => adicionarAoCarrinho(itens, p, null, REGISTROS.elosDePreco),
  [],
);
const PAGAMENTOS = configDeTeste({ pix: { desconto: { ativo: true, ajuste: pct(10) } } });
const DEZ_POR_CENTO: Ajuste = { modo: 'percentual', bp: bp(1000) };
const REGRA_COM_DESCONTO: RegraDePreco = {
  id: 'o1',
  origemId: 'o1',
  origemNome: 'Feira',
  ativo: true,
  comissao: null,
  descontoPadrao: DEZ_POR_CENTO,
  precosPorProduto: {},
  precosPorColecao: {},
  precosPorCategoria: {},
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

interface Opcoes {
  readonly itens?: readonly ItemDoCarrinho[];
  readonly gravando?: boolean;
  readonly regra?: RegraDePreco | null;
  readonly descontoManualInicial?: Ajuste;
}

function Carrinho({
  itens: iniciais = ITENS,
  gravando = false,
  regra = null,
  descontoManualInicial = { modo: 'valor', centavos: ZERO },
}: Opcoes) {
  const [itens, setItens] = useState(iniciais);
  const [forma, setForma] = useState('pix');
  const [descontoManual, setDescontoManual] = useState<Ajuste>(descontoManualInicial);
  const [desligados, setDesligados] = useState<readonly string[]>([]);
  const checkout = calcularCheckoutV2(itens, {
    ...REGISTROS_DO_CHECKOUT,
    contexto: { origemId: 'o1', regra, promocoes: [], pagamentos: PAGAMENTOS, formaId: forma },
    descontoManual,
    descontosDesligados: desligados,
  });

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
          formas={REGISTROS.formasDePagamento}
          descontos={
            <BlocoDeDescontos
              descontoManual={descontoManual}
              aoMudarManual={(valor) => {
                const limpo = Number.isFinite(valor) && valor > 0 ? valor : 0;
                setDescontoManual((a) =>
                  a.modo === 'valor'
                    ? { modo: 'valor', centavos: centavosDeReais(limpo) }
                    : { modo: 'percentual', bp: bpDePercentual(limpo) },
                );
              }}
              aoAlternarModoManual={() =>
                setDescontoManual((a) =>
                  a.modo === 'valor' ? { modo: 'percentual', bp: bp(0) } : { modo: 'valor', centavos: ZERO },
                )
              }
              ajustes={checkout.ajustes}
              aoAlternarAutomatico={(chave) =>
                setDesligados((atuais) =>
                  atuais.includes(chave) ? atuais.filter((k) => k !== chave) : [...atuais, chave],
                )
              }
              aoDefinirTodosAutomaticos={(ligar) =>
                setDesligados(ligar ? [] : checkout.ajustes.filter((a) => a.automatico).map((a) => a.chave))
              }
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

  it('forma de pagamento e interruptores automáticos: Pix tira 10%, pode desligar e trocar forma (PDVVEN-12, 18, 19)', () => {
    render(<Carrinho />);
    const pix = screen.getByRole('button', { name: /^Pix/ });
    expect(pix.getAttribute('aria-pressed')).toBe('true');
    expect(pix.textContent).toBe('Pix-10%');
    expect(screen.getByText('Subtotal:').nextSibling?.textContent).toBe('R$ 22,50');
    expect(screen.getByText('Pix (10%)')).toBeTruthy();
    expect(screen.getByText('TOTAL A PAGAR:').nextSibling?.textContent).toBe('R$ 20,25');

    fireEvent.click(screen.getByRole('switch', { name: 'Pix (10%)' }));
    expect(screen.getByText('TOTAL A PAGAR:').nextSibling?.textContent).toBe('R$ 22,50');

    fireEvent.click(screen.getByRole('button', { name: /^Dinheiro/ }));
    expect(screen.getByRole('button', { name: /^Dinheiro/ }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.queryByText('Pix (10%)')).toBeNull();
  });

  it('desconto manual soma ao automático e alterna R$/%; regra da origem entra automática (D-09, D-10, D-12)', () => {
    render(<Carrinho regra={REGRA_COM_DESCONTO} />);
    // Subtotal 22,50 -> regra 10% (-2,25 -> 20,25) -> pix 10% (-2,03 -> 18,22)
    expect(screen.getByText('Desconto da regra (10%)')).toBeTruthy();
    expect(screen.getByText('TOTAL A PAGAR:').nextSibling?.textContent).toBe('R$ 18,22');

    const campo = screen.getByLabelText<HTMLInputElement>('Valor do desconto manual');
    expect(campo.value).toBe('');
    fireEvent.change(campo, { target: { value: '2.22' } });
    expect(screen.getByText('TOTAL A PAGAR:').nextSibling?.textContent).toBe('R$ 16,00');

    fireEvent.click(screen.getByRole('button', { name: 'R$' }));
    expect(screen.getByRole('button', { name: '%' })).toBeTruthy();
    fireEvent.change(campo, { target: { value: '10' } });
    // 10% sobre 18,22 = 1,82 -> total 16,40
    expect(screen.getByText('TOTAL A PAGAR:').nextSibling?.textContent).toBe('R$ 16,40');
  });

  it('"Finalizar" chama a finalização; gravando, mostra "Gravando..." e trava o carrinho todo (PDVVEN-22, M10)', () => {
    finalizar.mockClear();
    render(<Carrinho />);
    fireEvent.click(screen.getByTitle('Finalizar Venda'));
    expect(finalizar).toHaveBeenCalledTimes(1);
    expect(screen.getByTitle('Finalizar Venda').textContent).toBe('FINALIZAR VENDA');

    cleanup();
    render(
      <Carrinho gravando regra={REGRA_COM_DESCONTO} descontoManualInicial={{ modo: 'valor', centavos: c(100) }} />,
    );
    expect(screen.getByTitle('Finalizar Venda').textContent).toBe('Gravando...');
    const travados = [
      screen.getByTitle('Finalizar Venda'),
      screen.getByRole('button', { name: /Limpar/ }),
      screen.getByRole('button', { name: 'Pôr mais 1 unidade de "Botton"' }),
      screen.getByRole('button', { name: 'Tirar 1 unidade de "Botton"' }),
      screen.getByRole('button', { name: /^Dinheiro/ }),
      screen.getByRole('button', { name: 'R$' }),
      screen.getByRole('button', { name: 'Desligar todos' }),
      screen.getByRole('switch', { name: 'Desconto da regra (10%)' }),
      screen.getByLabelText('Valor do desconto manual'),
    ];
    for (const controle of travados) expect((controle as HTMLButtonElement).disabled).toBe(true);
  });
});
