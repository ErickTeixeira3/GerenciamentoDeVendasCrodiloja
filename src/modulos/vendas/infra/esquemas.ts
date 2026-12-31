// Esquemas v2 das vendas (F6-T01.b; D-12, D-13, D-29, D-43, D-52, D-55, D-60, D-75; plano §5.2, "Venda v2";
// `03-modelo-dados-v2.md`). As declarações ficam em `../colecoes.ts`; o manifesto, em `../modulo.esquemas.ts`.
import * as z from 'zod/mini';

import {
  AJUSTE_OU_NULO,
  CENTAVOS,
  CENTAVOS_NAO_NEGATIVOS,
  entidadeEditavel,
  enumAberto,
  ID,
  ID_OU_NULO,
  INSTANTE,
  NAO_NEGATIVO,
  POSITIVO,
  registroDeCriacao,
  texto,
  UID,
  UNIDADE,
} from '@plataforma/infra/esquemas/base';

/** `{ id, versao }` da regra, de uma promoção ou da configuração das formas (D-75). */
const REFERENCIA_VERSIONADA = z.strictObject({ id: ID, versao: POSITIVO });

export const ITEM_DA_VENDA = z.strictObject({
  produtoId: ID,
  /** Nas vendas antigas (M012), igual ao `produtoId`. */
  varianteId: ID,
  /** `null` só nas vendas antigas, gravadas antes das versões. */
  produtoVersao: z.nullable(POSITIVO),
  tipoProduto: enumAberto(['simples']),
  nome: texto(200),
  varianteDescricao: texto(200),
  categoriaId: ID_OU_NULO,
  categoriaNome: z.nullable(texto(200)),
  colecaoId: ID_OU_NULO,
  colecaoNome: z.nullable(texto(200)),
  unidade: UNIDADE,
  /** Inteira, na menor unidade (D-33). */
  quantidade: POSITIVO,
  precoTabelaCentavos: CENTAVOS_NAO_NEGATIVOS,
  precoUnitarioCentavos: CENTAVOS_NAO_NEGATIVOS,
  origemPreco: enumAberto(['TABELA', 'REGRA_PRODUTO', 'REGRA_COLECAO', 'REGRA_CATEGORIA', 'MANUAL']),
  subtotalCentavos: CENTAVOS_NAO_NEGATIVOS,
  descontoAlocadoCentavos: CENTAVOS_NAO_NEGATIVOS,
  totalCentavos: CENTAVOS_NAO_NEGATIVOS,
});

/** Um ajuste da cascata, na ordem em que foi aplicado. */
export const AJUSTE_DA_VENDA = z.strictObject({
  chave: texto(120),
  /** `LEGADO`: o desconto sem auditoria das vendas migradas (R-0012), que a edição delas só mantém. */
  tipo: enumAberto(['PROMOCAO', 'DESCONTO_REGRA', 'FORMA_PAGAMENTO', 'MANUAL', 'LEGADO']),
  refId: ID_OU_NULO,
  nome: texto(200),
  /** `null` só nos descontos das vendas antigas sem configuração conhecida (R-0012). */
  config: AJUSTE_OU_NULO,
  baseCentavos: CENTAVOS_NAO_NEGATIVOS,
  valorCentavos: CENTAVOS_NAO_NEGATIVOS,
  automatico: z.boolean(),
});

export const COMISSAO_DA_VENDA = z.strictObject({
  tipo: enumAberto(['origem']),
  refId: ID_OU_NULO,
  /** `null` até a comissão por vendedor (E-09). */
  beneficiarioUid: z.nullable(UID),
  config: AJUSTE_OU_NULO,
  baseCentavos: CENTAVOS_NAO_NEGATIVOS,
  valorCentavos: CENTAVOS_NAO_NEGATIVOS,
});

/** O que a versão atual da venda baixou (D-43); vazio numa venda cancelada. */
export const ESTOQUE_APLICADO = z.strictObject({
  varianteId: ID,
  depositoId: ID,
  loteId: ID_OU_NULO,
  quantidade: POSITIVO,
});

/** `Lojas/{l}/Vendas/{id}`: entidade editável, sem custo (D-29). Exclusão é sempre cancelamento. */
export const ESQUEMA_DA_VENDA = entidadeEditavel({
  // Identificação
  codigo: texto(12).check(z.minLength(1)),
  status: enumAberto(['ativa', 'cancelada']),
  /** Relógio do aparelho. */
  registradaEm: INSTANTE,
  vendedorUid: UID,
  vendedorNome: texto(200),
  /** `null` só nas vendas antigas, gravadas antes do `appVersao` (F3-T07). */
  appVersao: z.nullable(texto(80)),
  versaoMotor: texto(40).check(z.minLength(1)),
  canal: enumAberto(['pdv']),
  // Contexto
  origemId: ID,
  origemNome: texto(200),
  /** `null` até as edições existirem (D-60). */
  edicaoId: ID_OU_NULO,
  depositoId: ID,
  depositoNome: texto(200),
  /** `null` até o caixa existir (E-05). */
  caixaId: ID_OU_NULO,
  /** Um único pagamento por venda (D-55); `transacao: null` até o pagamento integrado (E-04). */
  pagamentos: z
    .array(
      z.strictObject({ forma: ID, valorCentavos: CENTAVOS_NAO_NEGATIVOS, parcelas: POSITIVO, transacao: z.null() }),
    )
    .check(z.minLength(1), z.maxLength(1)),
  /** As versões usadas no cálculo, com todas as promoções ativas no momento; `null` nas vendas antigas. */
  contextoPreco: z.nullable(
    z.strictObject({
      regra: z.nullable(REFERENCIA_VERSIONADA),
      promocoes: z.array(REFERENCIA_VERSIONADA),
      pagamentos: z.nullable(z.strictObject({ versao: POSITIVO })),
    }),
  ),
  /** Chaves dos descontos automáticos desligados na venda (D-12). */
  descontosDesligados: z.array(texto(120)),
  /** Reservados (D-52). */
  clienteId: z.null(),
  documentoFiscal: z.null(),
  // Linhas e cálculo
  itens: z.array(ITEM_DA_VENDA).check(z.minLength(1)),
  ajustes: z.array(AJUSTE_DA_VENDA),
  comissoes: z.array(COMISSAO_DA_VENDA),
  // Totais
  subtotalCentavos: CENTAVOS_NAO_NEGATIVOS,
  descontoCentavos: CENTAVOS_NAO_NEGATIVOS,
  totalCentavos: CENTAVOS_NAO_NEGATIVOS,
  taxaCentavos: CENTAVOS_NAO_NEGATIVOS,
  comissaoCentavos: CENTAVOS_NAO_NEGATIVOS,
  /** `total − taxa`: pode ficar negativo se a taxa passar do total. */
  liquidoCentavos: CENTAVOS,
  itensQtd: NAO_NEGATIVO,
  // Estoque
  estoqueAplicado: z.array(ESTOQUE_APLICADO),
  // Consulta
  categoriaIds: z.array(ID),
  colecaoIds: z.array(ID),
  semCategoria: z.boolean(),
  semColecao: z.boolean(),
  // Outros
  observacoes: texto(2000),
  cancelamento: z.nullable(z.strictObject({ em: INSTANTE, porUid: UID, motivo: texto(500) })),
  /** `true` nas vendas criadas pela M012 a partir das da raiz. */
  legado: z.boolean(),
});

/**
 * `Lojas/{l}/VendasCustos/{vendaId}`: o custo gravado nas vendas antigas (D-13), só pela migração, como registro;
 * leitura só de quem vê custo (D-29).
 */
export const ESQUEMA_DO_CUSTO_DA_VENDA = registroDeCriacao({
  itens: z.array(z.strictObject({ produtoId: ID, varianteId: ID, custoUnitarioCentavos: CENTAVOS_NAO_NEGATIVOS })),
  custoCentavos: CENTAVOS_NAO_NEGATIVOS,
});
