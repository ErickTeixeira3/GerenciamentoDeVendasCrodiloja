// Mapper v1 do catálogo (F3-T02; D-64). Lê `Categorias`, `Colecoes` e `Produtos` no formato de hoje:
// - para o código novo, as entidades do domínio (`Categoria`, `Colecao`, `Produto`);
// - para as telas (no formato de hoje até a F6-T02, D-82), o mesmo objeto que os `subscribe*` da antiga fachada
//   entregavam.
import * as z from 'zod/mini';

import { centavosDeReais } from '@plataforma/dominio/dinheiro';
import {
  idDeReferenciaV1,
  lerV1,
  referenciaV1,
  nomeV1,
  NUMERO_V1,
  TEXTO_V1,
  type DocumentoV1,
} from '@plataforma/infra/v1';
import type { ClassificacaoDoCatalogo, Produto } from '../dominio/entidades';

export const ESQUEMA_CLASSIFICACAO_V1 = z.looseObject({
  nome: z.optional(z.unknown()),
  Nome: z.optional(z.unknown()),
  excluido: z.optional(z.unknown()),
});

export const ESQUEMA_PRODUTO_V1 = z.looseObject({
  nome: z.optional(z.unknown()),
  Nome: z.optional(z.unknown()),
  preco: NUMERO_V1,
  categoria: z.optional(z.unknown()),
  colecao: z.optional(z.unknown()),
  Colecao: z.optional(z.unknown()),
  colecaoRef: z.optional(z.unknown()),
  ativo: z.optional(z.unknown()),
  excluido: z.optional(z.unknown()),
  fotoUrl: TEXTO_V1,
  foto: TEXTO_V1,
  imagemUrl: TEXTO_V1,
  imagem: TEXTO_V1,
});

export function classificacaoDeV1(id: string, dados: unknown): ClassificacaoDoCatalogo {
  const d = lerV1(ESQUEMA_CLASSIFICACAO_V1, dados);
  return { id, nome: nomeV1(d, 'Sem Nome'), excluido: Boolean(d.excluido) };
}

const referenciaDaColecaoV1 = (d: DocumentoV1): unknown => d['colecao'] || d['Colecao'] || d['colecaoRef'];

export function produtoDeV1(id: string, dados: unknown): Produto {
  const d = lerV1(ESQUEMA_PRODUTO_V1, dados);
  const foto = d.fotoUrl || d.foto || d.imagemUrl || d.imagem;
  return {
    id,
    nome: nomeV1(d, 'Produto sem nome'),
    precoCentavos: centavosDeReais(d.preco),
    categoriaId: idDeReferenciaV1(d.categoria) || null,
    colecaoId: idDeReferenciaV1(referenciaDaColecaoV1(d)) || null,
    ativo: d.ativo !== false,
    excluido: Boolean(d.excluido),
    fotoUrl: foto || null,
  };
}

type ObjetoDaTela = Record<string, unknown> & { readonly id: string };

/** `Categorias` e `Colecoes` como as telas antigas recebem hoje. */
export function classificacaoParaTelaV1(id: string, dados: DocumentoV1): ObjetoDaTela {
  return { id, ...dados, nome: dados['nome'] || dados['Nome'] || 'Sem Nome' };
}

/** `Produtos` como as telas antigas recebem hoje (`subscribeProducts`). */
export function produtoParaTelaV1(id: string, dados: DocumentoV1): ObjetoDaTela {
  const colecaoRef = referenciaDaColecaoV1(dados);
  const categoria = dados['categoria'];
  return {
    id,
    ...dados,
    nome: dados['nome'] || dados['Nome'] || 'Produto sem nome',
    preco: Number(dados['preco'] || 0),
    precoCusto: Number(dados['precoCusto'] || 0),
    categoriaId: referenciaV1(categoria),
    colecaoId: referenciaV1(colecaoRef),
    ativo: dados['ativo'] !== false,
    fotoUrl: dados['fotoUrl'] || dados['foto'] || dados['imagemUrl'] || dados['imagem'] || '',
    estoque: typeof dados['estoque'] === 'number' ? dados['estoque'] : Number(dados['estoque']) || 0,
    estoquePorDeposito: dados['estoquePorDeposito'] || {},
  };
}
