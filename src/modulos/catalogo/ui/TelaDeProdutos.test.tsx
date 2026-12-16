// @vitest-environment jsdom
// A seção Produtos (F5-T05; PROD-*, TAXDEP-*): o título, as abas com as contagens, a lista com a busca e o botão
// "Novo Produto" no cabeçalho, a validação do formulário, ativar/inativar e a aba de categorias.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { violacoesGraves } from '../../../../tests/suporte/axe';
import { sucesso, type Result } from '@plataforma/dominio/erros';
import { toast } from '@plataforma/ui/avisos/toast';
import { criarStoreDeColecao, type ListaDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import type { AbaDaSecao } from '@plataforma/ui/layout/abas';
import { ProvedorDasAbas } from '@plataforma/ui/layout/ProvedorDasAbas';
import type { AcoesDoCatalogo } from './dependencias';
import { ProvedorDoCatalogo } from './ProvedorDoCatalogo';
import AbaDeProdutos from './produtos/AbaDeProdutos';
import AbaDeCategorias from './taxonomia/AbaDeCategorias';
import { TelaDeProdutos } from './TelaDeProdutos';

const lista = (itens: ListaDeTelaV1) => {
  const s = criarStoreDeColecao<ListaDeTelaV1>([]);
  s.receber(itens);
  return s;
};
const PRODUTOS: ListaDeTelaV1 = [
  { id: 'p1', nome: 'Botton', preco: 10, precoCusto: 4, estoque: 3, categoriaId: 'c1', ativo: true },
  { id: 'p2', nome: 'Adesivo', preco: 3, estoque: 0, categoriaId: '', ativo: false },
];
const CATEGORIAS: ListaDeTelaV1 = [{ id: 'c1', nome: 'Chaveiros' }];

let acoes: AcoesDoCatalogo;
let avisos: string[];
beforeEach(() => {
  type Gravar = (...args: unknown[]) => Promise<Result<unknown>>;
  const ok = () => vi.fn<Gravar>(async () => sucesso(undefined));
  const classificacao = () => ({ criar: ok(), renomear: ok(), excluir: ok() });
  acoes = {
    produtos: { criar: ok(), atualizar: ok(), alternarAtivo: ok(), excluir: ok() },
    categorias: classificacao(),
    colecoes: classificacao(),
  };
  avisos = [];
  for (const tipo of ['success', 'error', 'warning', 'info'] as const)
    vi.spyOn(toast, tipo).mockImplementation((m) => void avisos.push(m));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

async function montar(ativa: string) {
  const abas: AbaDaSecao[] = [
    { sub: 'lista', rotulo: 'Produtos', contagem: 2, Tela: AbaDeProdutos },
    { sub: 'categorias', rotulo: 'Categorias', contagem: 1, Tela: AbaDeCategorias },
  ];
  const listas = { produtos: lista(PRODUTOS), categorias: lista(CATEGORIAS), colecoes: lista([]) };
  const r = render(
    <ProvedorDasAbas valor={{ abas, ativa, irPara: () => undefined }}>
      <ProvedorDoCatalogo valor={{ listas, acoes }}>
        <TelaDeProdutos />
      </ProvedorDoCatalogo>
    </ProvedorDasAbas>,
  );
  await act(async () => undefined);
  return r;
}

describe('seção Produtos', () => {
  it('mostra o título, as abas com contagem e a lista, sem violações graves', async () => {
    const { container } = await montar('lista');
    expect(screen.getByText('Catálogo & Categorias')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Produtos (2)' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Novo Produto/ })).toBeTruthy();
    expect(screen.getByText('Botton')).toBeTruthy();
    fireEvent.change(screen.getByPlaceholderText('Pesquisar por nome do produto...'), { target: { value: 'ades' } });
    expect(screen.queryByText('Botton')).toBeNull();
    expect(await violacoesGraves(container)).toEqual([]);
  });

  it('o formulário recusa produto sem nome ou preço; inativar avisa que some do PDV', async () => {
    await montar('lista');
    fireEvent.click(screen.getByRole('button', { name: /Novo Produto/ }));
    fireEvent.submit(screen.getByRole('button', { name: 'Cadastrar Produto' }).closest('form')!);
    await act(async () => undefined);
    expect(avisos).toContain('Informe o nome do produto e um preço de venda válido!');
    expect(acoes.produtos.criar).not.toHaveBeenCalled();
    fireEvent.click(screen.getAllByTitle('Inativar produto')[0]!);
    await act(async () => undefined);
    expect(acoes.produtos.alternarAtivo).toHaveBeenCalledWith('p1', true);
    expect(avisos).toContain('"Botton" inativado (não aparecerá no PDV).');
  });

  it('a aba de categorias cria uma categoria e emite aviso não bloqueante ao duplicar nome', async () => {
    await montar('categorias');
    fireEvent.change(screen.getByPlaceholderText('Nome da nova categoria (ex: Chaveiros, Canecas...)'), {
      target: { value: 'Canecas' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Adicionar/ }));
    await act(async () => undefined);
    expect(acoes.categorias.criar).toHaveBeenCalledWith('Canecas');
    expect(avisos).toContain('Categoria "Canecas" criada!');

    fireEvent.change(screen.getByPlaceholderText('Nome da nova categoria (ex: Chaveiros, Canecas...)'), {
      target: { value: ' chaveiros ' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Adicionar/ }));
    await act(async () => undefined);
    expect(avisos).toContain('Já existe uma categoria chamada "chaveiros".');
    expect(acoes.categorias.criar).toHaveBeenCalledWith('chaveiros');
  });

  it('F7-T10: produto com nome duplicado emite aviso sem bloquear o cadastro', async () => {
    await montar('lista');
    fireEvent.click(screen.getByRole('button', { name: /Novo Produto/ }));
    fireEvent.change(screen.getByLabelText('Nome do Produto *'), { target: { value: ' botton ' } });
    fireEvent.change(screen.getByLabelText('Preço de Venda *'), { target: { value: '1200' } });
    fireEvent.submit(screen.getByRole('button', { name: 'Cadastrar Produto' }).closest('form')!);
    await act(async () => undefined);
    expect(avisos).toContain('Já existe um produto chamado "botton".');
    expect(acoes.produtos.criar).toHaveBeenCalledTimes(1);
  });

  it('M13 corrigido: produto novo inicia sem categoria/coleção e filtro "Sem categoria" inclui id órfão', async () => {
    await montar('lista');
    fireEvent.click(screen.getByRole('button', { name: /Novo Produto/ }));
    expect((screen.getByLabelText('Categoria') as HTMLSelectElement).value).toBe('');
    expect((screen.getByLabelText('Coleção') as HTMLSelectElement).value).toBe('');

    cleanup();
    const listas = {
      produtos: lista([...PRODUTOS, { id: 'p3', nome: 'Pin Órfão', preco: 8, categoriaId: 'apagada', ativo: true }]),
      categorias: lista(CATEGORIAS),
      colecoes: lista([]),
    };
    render(
      <ProvedorDasAbas
        valor={{
          abas: [{ sub: 'lista', rotulo: 'Produtos', Tela: AbaDeProdutos }],
          ativa: 'lista',
          irPara: () => undefined,
        }}
      >
        <ProvedorDoCatalogo valor={{ listas, acoes }}>
          <TelaDeProdutos />
        </ProvedorDoCatalogo>
      </ProvedorDasAbas>,
    );
    await act(async () => undefined);
    fireEvent.click(screen.getByRole('button', { name: /Todas as categorias/i }));
    fireEvent.click(screen.getByLabelText('Sem categoria'));
    expect(screen.queryByText('Botton')).toBeNull();
    expect(screen.getByText('Adesivo')).toBeTruthy();
    expect(screen.getByText('Pin Órfão')).toBeTruthy();
  });
});
