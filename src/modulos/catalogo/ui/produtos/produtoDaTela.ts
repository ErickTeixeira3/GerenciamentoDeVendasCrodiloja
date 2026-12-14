// O produto da lista da sessão (formato de hoje, D-82) nos campos que as telas de produtos e estoque usam (F5-T05).
import type { ListaDeTelaV1, ObjetoDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import type { Classificacao, ProdutoCatalogavel } from '../../dominio/catalogoV1';

export interface ProdutoDaTela extends ProdutoCatalogavel {
  readonly nome: string;
  readonly preco: number;
  readonly precoCusto: number;
  readonly categoriaId: string;
  readonly colecaoId: string;
  readonly ativo: boolean;
  /** O total de hoje (`estoque`). */
  readonly estoque: number;
  readonly fotoUrl: string;
  /** O documento como veio, para o estoque por depósito e a auditoria da edição. */
  readonly doc: ObjetoDeTelaV1;
}

const texto = (v: unknown) => (typeof v === 'string' ? v : '');

export const produtoDaTela = (o: ObjetoDeTelaV1): ProdutoDaTela => ({
  id: o.id,
  nome: texto(o['nome']),
  preco: Number(o['preco']) || 0,
  precoCusto: Number(o['precoCusto']) || 0,
  categoriaId: texto(o['categoriaId']),
  colecaoId: texto(o['colecaoId']),
  ativo: o['ativo'] !== false,
  estoque: Number(o['estoque']) || 0,
  fotoUrl: texto(o['fotoUrl']),
  doc: o,
});

/** Categoria ou coleção da lista da sessão. */
export interface ClassificacaoDaTela extends Classificacao {
  readonly nome: string;
}

const porNome = (a: { nome: string }, b: { nome: string }) =>
  a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' });

/** Os produtos em A-Z, como a tela de hoje os mostra. */
export const produtosEmOrdem = (lista: ListaDeTelaV1): ProdutoDaTela[] => lista.map(produtoDaTela).sort(porNome);

export const classificacoesEmOrdem = (lista: ListaDeTelaV1): ClassificacaoDaTela[] =>
  lista.map((o) => ({ id: o.id, nome: texto(o['nome']) })).sort(porNome);
