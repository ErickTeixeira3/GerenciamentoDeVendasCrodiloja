// @vitest-environment jsdom
// O catálogo do PDV (F5-T03.a; PDVCAT-01 a PDVCAT-16; DoD-20): grupos, busca, chips, cards e foto ampliada.
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { violacoesGraves } from '../../../../../tests/suporte/axe';
import { regraDeLegado } from '@modulos/precificacao/publico/dominio';
import type { ListaDeTelaV1, ObjetoDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import { PainelDoCatalogo, type PropsDoPainelDoCatalogo } from './PainelDoCatalogo';

const AGORA = new Date('2026-12-11T12:00:00Z');
const PRODUTOS: ListaDeTelaV1 = [
  { id: 'p1', nome: 'Botton Azul', categoriaId: 'bottons', preco: 10 },
  { id: 'p2', nome: 'Adesivo Lua', categoriaId: 'adesivos', preco: 5, fotoUrl: 'data:image/png;base64,AA==' },
  { id: 'p3', nome: 'Ímã Sol', categoriaId: '', preco: 8 },
  { id: 'p4', nome: 'Botton Velho', categoriaId: 'bottons', preco: 9, ativo: false },
  { id: 'p5', nome: 'Avulso', categoriaId: 'excluida', preco: 3 },
];
const CATEGORIAS: ListaDeTelaV1 = [
  { id: 'adesivos', nome: 'Adesivos' },
  { id: 'bottons', nome: 'Bottons' },
];
// 3 bottons vendidos há um mês e 1 adesivo há 7 meses: Bottons vem antes de Adesivos.
const VENDAS: ListaDeTelaV1 = [
  { id: 'v1', criadoEm: '2026-11-11T12:00:00Z', itens: [{ produtoId: 'p1', quantidade: 3 }] },
  { id: 'v2', criadoEm: '2026-05-01T12:00:00Z', itens: [{ produtoId: 'p2', categoriaId: 'adesivos', quantidade: 1 }] },
];

let adicionados: ObjetoDeTelaV1[];
let removidos: string[];
let irParaProdutos: ReturnType<typeof vi.fn<() => void>>;

beforeEach(() => {
  adicionados = [];
  removidos = [];
  irParaProdutos = vi.fn<() => void>();
});
afterEach(cleanup);

function renderizar(props: Partial<PropsDoPainelDoCatalogo> = {}) {
  return render(
    <PainelDoCatalogo
      produtos={PRODUTOS}
      categorias={CATEGORIAS}
      vendas={VENDAS}
      regra={null}
      quantidades={new Map()}
      aoAdicionar={(p) => void adicionados.push(p)}
      aoRemoverUm={(id) => void removidos.push(id)}
      cabecalhoOculto={false}
      definirCabecalhoOculto={() => undefined}
      aoIrParaProdutos={irParaProdutos}
      agora={() => AGORA}
      {...props}
    />,
  );
}

const grupos = () => screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
const chips = () =>
  within(screen.getByRole('group', { name: 'Categorias' }))
    .getAllByRole('button')
    .map((b) => b.textContent);

describe('PainelDoCatalogo', () => {
  it('[PDVCAT-01, 03, 04, 06, 07] só ativos, categorias pelas vendas de 6 meses, "Outros" no fim', async () => {
    renderizar();
    expect(await violacoesGraves()).toEqual([]);
    expect(grupos()).toEqual(['Bottons:', 'Adesivos:', 'Outros:']);
    expect(screen.queryByTitle('Botton Velho')).toBeNull();
    expect(chips()).toEqual(['Todos (4)', 'Bottons(1)', 'Adesivos(1)']);
    expect(screen.getByRole('button', { name: /^Bottons/ })).toHaveAttribute(
      'title',
      'Bottons: 3 vendida(s) nos últimos 6 meses',
    );
    expect(screen.getByRole('button', { name: /^Adesivos/ })).toHaveAttribute(
      'title',
      'Adesivos: sem vendas nos últimos 6 meses',
    );
    const outros = screen.getByRole('region', { name: 'Outros' });
    expect(within(outros).getByText('2 itens')).toBeTruthy();
    expect(within(screen.getByRole('region', { name: 'Bottons' })).getByText('1 item')).toBeTruthy();
  });

  it('[PDVCAT-02, 03, 07, 09] busca por nome e várias categorias; "Todos" limpa; nada no filtro mostra o aviso', () => {
    renderizar();
    fireEvent.change(screen.getByPlaceholderText('Buscar por nome do produto...'), { target: { value: ' LUA ' } });
    expect(grupos()).toEqual(['Adesivos:']);
    fireEvent.click(screen.getByTitle('Limpar busca'));
    fireEvent.click(screen.getByRole('button', { name: /^Adesivos/ }));
    expect(screen.getByRole('button', { name: /^Adesivos/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Todos (4)' })).toHaveAttribute('aria-pressed', 'false');
    expect(grupos()).toEqual(['Adesivos:']);
    fireEvent.click(screen.getByRole('button', { name: /^Bottons/ }));
    expect(grupos()).toEqual(['Bottons:', 'Adesivos:']);
    fireEvent.click(screen.getByRole('button', { name: /^Adesivos/ }));
    expect(grupos()).toEqual(['Bottons:']);
    fireEvent.click(screen.getByRole('button', { name: 'Todos (4)' }));
    expect(grupos()).toEqual(['Bottons:', 'Adesivos:', 'Outros:']);
    fireEvent.change(screen.getByPlaceholderText('Buscar por nome do produto...'), { target: { value: 'ima' } });
    expect(screen.getByText('Nenhum produto encontrado para o filtro selecionado.')).toBeTruthy();
  });

  it('[PDVCAT-05] "Ver todas" abre a grade de categorias e "Recolher" volta a uma linha', () => {
    renderizar();
    const botao = screen.getByRole('button', { name: 'Ver todas' });
    expect(botao).toHaveAttribute('title', 'Mostrar todas as categorias');
    fireEvent.click(botao);
    expect(screen.getByRole('button', { name: 'Recolher' })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button', { name: 'Recolher' })).toHaveAttribute(
      'title',
      'Recolher categorias para 1 linha',
    );
  });

  it('[PDVCAT-10, 11, 14] tocar no card ou no "+" adiciona; o "−" tira uma; a quantidade aparece', () => {
    renderizar({ quantidades: new Map([['p1', 2]]) });
    fireEvent.click(screen.getByTitle('Adesivo Lua'));
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar 1 unidade de "Ímã Sol"' }));
    expect(adicionados.map((p) => p.id)).toEqual(['p2', 'p3']);
    const card = screen.getByTitle('Botton Azul').closest<HTMLElement>('[role="presentation"]')!;
    expect(within(card).getByText('2')).toBeTruthy();
    fireEvent.click(within(card).getByTitle('Remover 1 unidade do carrinho'));
    expect(removidos).toEqual(['p1']);
    expect(adicionados).toHaveLength(2);
    expect(screen.getAllByTitle('Remover 1 unidade do carrinho')).toHaveLength(1);
  });

  it('[PDVCAT-13, 15, 16] a foto abre ampliada sem adicionar; preço de regra com o de tabela riscado', async () => {
    const regra = regraDeLegado({ id: 'r', origemId: 'o', precosPorProduto: { p1: 7.5 } });
    renderizar({ regra });
    const card = screen.getByTitle('Botton Azul').closest<HTMLElement>('[role="presentation"]')!;
    expect(within(card).getByText('R$ 10,00')).toBeTruthy();
    expect(within(card).getByText('R$ 7,50')).toBeTruthy();
    expect(screen.getByText('R$ 5,00')).toBeTruthy();
    fireEvent.click(screen.getByTitle('Ver foto ampliada'));
    expect(adicionados).toEqual([]);
    expect(screen.getByRole('dialog', { name: 'Adesivo Lua' })).toBeTruthy();
    expect(await violacoesGraves()).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('[PDVCAT-08] sem produtos, o convite leva ao cadastro', () => {
    renderizar({ produtos: [] });
    expect(screen.getByRole('heading', { name: 'Nenhum produto cadastrado ainda' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Ir para Cadastro de Produtos' }));
    expect(irParaProdutos).toHaveBeenCalledOnce();
  });
});
