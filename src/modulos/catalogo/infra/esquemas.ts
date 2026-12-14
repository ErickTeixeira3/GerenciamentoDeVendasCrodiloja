// Esquemas v2 das coleções do catálogo (F6-T01.b; D-21, D-29, D-51; plano §5.2; `docs/refatoracao/03-modelo-dados-v2.md`).
// As declarações ficam em `../colecoes.ts`; o manifesto, em `../modulo.esquemas.ts`.
import * as z from 'zod/mini';

import {
  CENTAVOS_NAO_NEGATIVOS,
  entidadeEditavel,
  enumAberto,
  ID,
  ID_OU_NULO,
  INSTANTE,
  mapaPorId,
  NAO_NEGATIVO,
  NOME,
  POSITIVO,
  texto,
  UNIDADE,
  versaoDaEntidade,
} from '@plataforma/infra/esquemas/base';

/** `Categorias` e `Colecoes`: só o nome e a forma de busca (fim do `Nome` duplicado). */
const CAMPOS_DO_AGRUPAMENTO = { nome: NOME, nomeBusca: texto(200) };
export const ESQUEMA_DA_CATEGORIA = entidadeEditavel(CAMPOS_DO_AGRUPAMENTO);
export const ESQUEMA_DA_COLECAO = entidadeEditavel(CAMPOS_DO_AGRUPAMENTO);

/** Variante (D-51): todo produto tem pelo menos uma; a do produto simples tem o id do produto. */
export const VARIANTE = z.strictObject({
  id: ID,
  atributos: z.record(texto(60), texto(100)),
  sku: z.nullable(texto(60)),
  codigoBarras: z.nullable(texto(60)),
  /** `null` = o preço do produto. */
  precoCentavos: z.nullable(CENTAVOS_NAO_NEGATIVOS),
  unidade: UNIDADE,
  /** Casas decimais da unidade (D-33): a quantidade é inteira na menor unidade. */
  casasDecimais: NAO_NEGATIVO.check(z.lte(3)),
  controlaLote: z.boolean(),
  ativo: z.boolean(),
});

const CAMPOS_DO_PRODUTO = {
  nome: NOME,
  nomeBusca: texto(200),
  /** Registro de tipos de produto (E-11); hoje só `simples`. */
  tipo: enumAberto(['simples']),
  controlaEstoque: z.boolean(),
  precoCentavos: CENTAVOS_NAO_NEGATIVOS,
  categoriaId: ID_OU_NULO,
  colecaoId: ID_OU_NULO,
  /** `null` = todas as lojas (Q-29). */
  disponivelEm: z.nullable(z.array(ID)),
  canais: z.array(enumAberto(['pdv'])),
  /** Eixos de variação (Tamanho, Cor…); vazio hoje. */
  opcoes: z.array(z.strictObject({ nome: texto(60), valores: z.array(texto(60)) })),
  variantes: z.array(VARIANTE).check(z.minLength(1)),
  /** Kits (E-11): vazio hoje. */
  componentes: z.array(z.strictObject({ produtoId: ID, varianteId: ID, quantidade: POSITIVO })),
  ativo: z.boolean(),
  /** WebP de até 8 KB em data URL. */
  miniatura: z.nullable(texto(11_000)),
  temFoto: z.boolean(),
};
/** `Produtos`, versionada (D-75): sem custo (D-29) e sem estoque. */
export const ESQUEMA_DO_PRODUTO = entidadeEditavel(CAMPOS_DO_PRODUTO);
export const ESQUEMA_DA_VERSAO_DO_PRODUTO = versaoDaEntidade(CAMPOS_DO_PRODUTO);

/** `ProdutosCustos/{produtoId}`: leitura só de quem vê custo (D-29); o histórico só acrescenta. */
export const ESQUEMA_DOS_CUSTOS = entidadeEditavel({
  porVariante: mapaPorId(
    z.strictObject({
      custoCentavos: CENTAVOS_NAO_NEGATIVOS,
      historico: z.array(z.strictObject({ desde: INSTANTE, custoCentavos: CENTAVOS_NAO_NEGATIVOS })),
    }),
  ),
});

/** `FotosProdutos/{produtoId}` (D-21): WebP de 600 px, até 300 KB, lida sob demanda. */
export const ESQUEMA_DA_FOTO = entidadeEditavel({
  dataUrl: texto(410_000),
  bytes: NAO_NEGATIVO.check(z.lte(300 * 1024)),
  largura: POSITIVO,
  altura: POSITIVO,
});
