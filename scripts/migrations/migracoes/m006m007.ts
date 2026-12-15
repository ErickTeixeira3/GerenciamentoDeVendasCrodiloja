// M006 e M007 (F6-T04; plano §6.3; D-21, D-29, D-51, S-05, S-06; §2.6): produtos v2 com a variante única, o custo
// em `ProdutosCustos` e a foto em `FotosProdutos`, com a miniatura no produto.
import { centavosDeReais } from '@plataforma/dominio/dinheiro';
import {
  contagemDaColecao,
  documentosDaEntidade,
  idDeReferencia,
  nomeBusca,
  nomeV2,
  type DocV2,
  type Migracao,
} from '../lib/comuns';
import type { ContextoDaMigracao, DocDaRaiz } from '../lib/contexto';
import type { Documento } from '../lib/valores';
import { metadadosComExclusao } from './m003a005';

/** Reais (número ou texto) → centavos, avisando quando havia mais de 2 casas ou valor negativo (M006). */
export function centavosComAviso(valor: unknown, onde: string, avisos: string[]): number {
  const reais = typeof valor === 'number' ? valor : Number(valor) || 0;
  const centavos = centavosDeReais(reais);
  if (Math.abs(reais * 100 - Math.round(reais * 100)) > 1e-6)
    avisos.push(`${onde}: ${reais} tinha mais de 2 casas; arredondado para ${centavos} centavos (half-up).`);
  if (centavos < 0) {
    avisos.push(`${onde}: valor negativo (${centavos} centavos) gravado como 0.`);
    return 0;
  }
  return centavos;
}

/** A variante única do produto simples (D-51): o mesmo id do produto. */
export const varianteUnica = (produtoId: string): Documento => ({
  id: produtoId,
  atributos: {},
  sku: null,
  codigoBarras: null,
  precoCentavos: null,
  unidade: 'un',
  casasDecimais: 0,
  controlaLote: false,
  ativo: true,
});

const colecaoDoProdutoV1 = (d: Documento): unknown => d['colecao'] || d['Colecao'] || d['colecaoRef'];

/** O produto v2 (sem custo e sem estoque), a partir do documento da raiz. */
export function produtoV2(ctx: ContextoDaMigracao, p: DocDaRaiz, avisos: string[]): Documento {
  const d = p.dados;
  const nome = nomeV2('Produto sem nome', d['nome'], d['Nome']);
  const foto = ctx.fotos.porProduto.get(p.id);
  return {
    ...metadadosComExclusao(ctx, d),
    nome,
    nomeBusca: nomeBusca(nome),
    tipo: 'simples',
    controlaEstoque: true,
    precoCentavos: centavosComAviso(d['preco'], `Produto ${p.id}, preço`, avisos),
    categoriaId: idDeReferencia(d['categoria']) ?? idDeReferencia(d['categoriaId']),
    colecaoId: idDeReferencia(colecaoDoProdutoV1(d)) ?? idDeReferencia(d['colecaoId']),
    disponivelEm: null,
    canais: ['pdv'],
    opcoes: [],
    variantes: [varianteUnica(p.id)],
    componentes: [],
    // S-06: `ativo: null` (ou ausente) quer dizer ativo, como o app já trata.
    ativo: d['ativo'] !== false,
    miniatura: foto?.miniatura ?? null,
    temFoto: Boolean(foto),
  };
}

export const M006: Migracao = {
  id: 'M006',
  descricao: 'Produtos v2: centavos, variante única, Versoes/1 e o custo em ProdutosCustos',
  dependeDe: [],
  gerar(ctx) {
    const avisos: string[] = [];
    const documentos: DocV2[] = [];
    const produtos = ctx.docs('empresa/Produtos');
    let ativoNulo = 0;
    for (const p of produtos) {
      if (p.dados['ativo'] === null || p.dados['ativo'] === undefined) ativoNulo++;
      const produto = produtoV2(ctx, p, avisos);
      documentos.push(
        ...documentosDaEntidade(ctx, {
          chave: 'empresa/Produtos',
          id: p.id,
          dados: produto,
          origemNaRaiz: `${ctx.naRaiz.colecao('empresa/Produtos')}/${p.id}`,
        }),
      );
      const custoCentavos = centavosComAviso(p.dados['precoCusto'], `Produto ${p.id}, custo`, avisos);
      documentos.push(
        ...documentosDaEntidade(ctx, {
          chave: 'empresa/ProdutosCustos',
          id: p.id,
          origemNaRaiz: `${ctx.naRaiz.colecao('empresa/Produtos')}/${p.id} (precoCusto)`,
          dados: {
            ...metadadosComExclusao(ctx, p.dados),
            porVariante: {
              [p.id]: { custoCentavos, historico: [{ desde: produto['criadoEm'] ?? ctx.raiz.lidaEm, custoCentavos }] },
            },
          },
        }),
      );
    }
    if (ativoNulo) avisos.push(`${ativoNulo} produto(s) com ativo nulo ou ausente ficam ativos (S-06).`);
    avisos.push(
      'Versoes/1 de cada produto é o produto de hoje, vigente desde a criação (S-05): os logs da raiz só têm estoque.',
    );
    return {
      documentos,
      avisos,
      contagens: [
        contagemDaColecao(ctx, 'Produtos', produtos.length, documentos, 'empresa/Produtos'),
        contagemDaColecao(ctx, 'Produtos → ProdutosCustos', produtos.length, documentos, 'empresa/ProdutosCustos'),
      ],
    };
  },
};

export const M007: Migracao = {
  id: 'M007',
  descricao: 'Fotos: a foto de hoje vai para FotosProdutos/{id} (a miniatura fica no produto, M006)',
  dependeDe: [],
  gerar(ctx) {
    const documentos: DocV2[] = [];
    const produtos = ctx.docs('empresa/Produtos');
    for (const p of produtos) {
      const foto = ctx.fotos.porProduto.get(p.id);
      if (!foto) continue;
      documentos.push(
        ...documentosDaEntidade(ctx, {
          chave: 'empresa/FotosProdutos',
          id: p.id,
          origemNaRaiz: `${ctx.naRaiz.colecao('empresa/Produtos')}/${p.id} (foto)`,
          dados: {
            ...metadadosComExclusao(ctx, p.dados),
            dataUrl: foto.dataUrl,
            bytes: foto.bytes,
            largura: foto.largura,
            altura: foto.altura,
          },
        }),
      );
    }
    const comFoto = produtos.filter((p) => ['fotoUrl', 'foto', 'imagemUrl', 'imagem'].some((c) => p.dados[c])).length;
    return {
      documentos,
      avisos: [...ctx.fotos.avisos],
      contagens: [
        contagemDaColecao(ctx, 'Produtos com foto → FotosProdutos', comFoto, documentos, 'empresa/FotosProdutos'),
      ],
    };
  },
};
