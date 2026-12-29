// Esquemas v2 das coleções da plataforma (F6-T01.a; D-44, D-49, D-56 a D-59, D-61, D-67, D-69, D-71, D-74; plano
// §5.2 e §5.5; `docs/refatoracao/03-modelo-dados-v2.md`). As declarações ficam em `plataforma/modulo.dados.ts`.
import * as z from 'zod/mini';

import { LIMITES } from '../../assinatura/assinatura';
import {
  contador,
  DIA,
  entidadeEditavel,
  enumAberto,
  ID,
  ID_OU_NULO,
  INSTANTE,
  INSTANTE_OU_NULO,
  mapaPorId,
  NAO_NEGATIVO,
  NOME,
  POSITIVO,
  registroDeCriacao,
  SCHEMA_VERSAO_V2,
  texto,
  UID,
  versaoDaEntidade,
} from './base';
import type { Dados } from '../../aplicacao/unidadeDeTrabalho';
import { SCHEMA_VERSAO_DOS_ALERTAS } from '../../modulo.dados';

// ——— Globais ———

/** `Sistema/app` (D-44): a versão mínima e a manutenção. Só scripts gravam; qualquer conta logada lê. */
export const ESQUEMA_DO_SISTEMA_APP = entidadeEditavel({
  versaoMinimaApp: z.nullable(texto(40)),
  manutencao: z.strictObject({ ativa: z.boolean(), mensagem: texto(500) }),
});

/** Limite numérico do plano: `null` = sem limite (D-59). */
const LIMITE = z.nullable(NAO_NEGATIVO);
export const LIMITES_DO_PLANO = z.strictObject(Object.fromEntries(LIMITES.map((l) => [l, LIMITE])));
export const RECURSOS_DO_PLANO = z.record(z.string().check(z.regex(/^[a-z][\w.]*$/)), z.boolean());

const CAMPOS_DO_PLANO = {
  nome: NOME,
  /** Aparece para contratar. */
  publico: z.boolean(),
  limites: LIMITES_DO_PLANO,
  recursos: RECURSOS_DO_PLANO,
  testeDias: NAO_NEGATIVO,
  ordem: NAO_NEGATIVO,
};
/** `Planos/{planoId}` (D-59), versionado: a empresa guarda a cópia resolvida com a `planoVersao`. */
export const ESQUEMA_DO_PLANO = entidadeEditavel(CAMPOS_DO_PLANO);
export const ESQUEMA_DA_VERSAO_DO_PLANO = versaoDaEntidade(CAMPOS_DO_PLANO);

/** `Usuarios/{uid}`: perfil global (D-49); os papéis ficam em `Membros`, e o de admin, na claim. */
export const ESQUEMA_DO_USUARIO = entidadeEditavel({
  nome: texto(),
  ultimoContexto: z.nullable(z.strictObject({ empresaId: ID, lojaId: ID })),
  preferencias: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])),
  aceites: z.array(z.strictObject({ documento: texto(80), versao: texto(40), em: INSTANTE })),
});

/** `ErrosApp/{uid}-{AAAA-MM-DD}-{hash}`: um documento por erro, conta e dia (D-78). Só criação. */
export const ESQUEMA_DO_ERRO_DO_APP = registroDeCriacao({
  empresaId: ID_OU_NULO,
  lojaId: ID_OU_NULO,
  appVersao: texto(80),
  rota: texto(500),
  mensagem: texto(2000),
  pilha: texto(8192),
  contexto: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])),
});

/** `Migracoes/{id}` (plano §6.2): estado de cada migração em cada empresa. Só scripts. */
export const ESQUEMA_DA_MIGRACAO = entidadeEditavel({
  migracao: texto(20),
  empresaId: ID,
  ambiente: enumAberto(['emulator', 'hml', 'prod']),
  executadaEm: INSTANTE,
  executadaPor: UID,
  status: enumAberto(['simulada', 'aplicada', 'verificada', 'falhou', 'desfeita']),
  contagens: z.record(z.string(), NAO_NEGATIVO),
  backup: z.nullable(texto(500)),
  verificacao: z.nullable(z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()]))),
});

// ——— Da empresa ———

/** Situação da empresa (D-59); a de uma loja é só ativa ou encerrada. */
export const SITUACOES_DA_EMPRESA = ['ativa', 'em_teste', 'suspensa', 'encerrada'] as const;
export const SITUACOES_DA_LOJA = ['ativa', 'encerrada'] as const;

/** Cópia resolvida do plano na empresa (D-59), lida pelas regras sem leitura extra. */
export const ASSINATURA = z.strictObject({
  planoId: ID,
  planoVersao: POSITIVO,
  limites: LIMITES_DO_PLANO,
  recursos: RECURSOS_DO_PLANO,
  /** Fim do período de teste; depois dele, só um aviso na tela (D-83). */
  testeAte: INSTANTE_OU_NULO,
  desde: INSTANTE,
});

/**
 * `Empresas/{empresaId}` (D-56, D-59, D-74). `formatoDosDados` é o formato geral da empresa, usado pelas migrações
 * grandes (D-64); `schemaVersao` (dos metadados) é o formato deste documento. Separados para nenhum campo ter dois
 * significados (§4.8).
 */
export const ESQUEMA_DA_EMPRESA = entidadeEditavel({
  nome: NOME,
  /** CNPJ ou CPF, reservado (E-02). */
  documento: z.nullable(texto(20)),
  situacao: enumAberto(SITUACOES_DA_EMPRESA),
  assinatura: ASSINATURA,
  titularUid: UID,
  situacaoLojas: mapaPorId(enumAberto(SITUACOES_DA_LOJA)),
  formatoDosDados: POSITIVO,
});

/** `Empresas/{e}/Lojas/{lojaId}` (D-53, D-58, D-67). */
export const ESQUEMA_DA_LOJA = entidadeEditavel({
  nome: NOME,
  situacao: enumAberto(SITUACOES_DA_LOJA),
  localizacao: z.strictObject({
    pais: z.string().check(z.regex(/^[A-Z]{2}$/)),
    moeda: z.string().check(z.regex(/^[A-Z]{3}$/)),
    idioma: texto(20),
    fusoHorario: texto(60),
  }),
  marca: z.strictObject({ logo: z.nullable(texto(300_000)), tema: texto(40) }),
});

export const PAPEIS_NA_EMPRESA = ['titular', 'gerente'] as const;
export const PAPEIS_NA_LOJA = ['gerente', 'vendedor'] as const;
const GRUPOS = z.array(texto(80));

/** `Empresas/{e}/Membros/{uid}` (D-57, D-71): os papéis e as permissões resolvidas, que as regras leem. */
export const ESQUEMA_DO_MEMBRO = entidadeEditavel({
  uid: UID,
  nome: texto(),
  papelEmpresa: z.nullable(enumAberto(PAPEIS_NA_EMPRESA)),
  lojas: mapaPorId(enumAberto(PAPEIS_NA_LOJA)),
  permissoes: z.strictObject({ empresa: GRUPOS, lojas: mapaPorId(GRUPOS) }),
  ativo: z.boolean(),
});

/** `Empresas/{e}/Convites/{id}` (D-48; F8-T11). */
export const ESQUEMA_DO_CONVITE = entidadeEditavel({
  email: texto(320),
  papelEmpresa: z.nullable(enumAberto(PAPEIS_NA_EMPRESA)),
  lojas: mapaPorId(enumAberto(PAPEIS_NA_LOJA)),
  situacao: enumAberto(['pendente', 'aceito', 'expirado', 'cancelado']),
  expiraEm: INSTANTE,
});

/** `Empresas/{e}/Uso/atual` (D-59): itens ativos de cada cadastro com limite. Contador. */
export const ESQUEMA_DO_USO_ATUAL = contador({
  lojas: NAO_NEGATIVO,
  produtos: NAO_NEGATIVO,
  depositos: NAO_NEGATIVO,
  membros: NAO_NEGATIVO,
  fotos: NAO_NEGATIVO,
});

/** `Empresas/{e}/Uso/{AAAA-MM}` (D-59, Q-30): vendas registradas no mês. Contador; o limite só avisa. */
export const ESQUEMA_DO_USO_DO_MES = contador({ vendas: NAO_NEGATIVO });

/** Origem de um registro de auditoria. */
export const ORIGENS_DA_AUDITORIA = ['app', 'script', 'migracao'] as const;

/**
 * Entradas no `estoqueDelta` de uma operação (F6-T06.b; F11-T02, D-88): as regras conferem cada uma sem laço, e o
 * limite de 1.000 expressões por documento é medido no emulador (`tests/rules/v2/tetoDoEstoque.test.ts`). Quem chega
 * nele é o `Estoques/{depósito}`, que confere todas as variantes da operação: uns 17 por depósito, com a conferência
 * desenrolada até 20. A maior venda real tem 7 pares (14 na edição que muda de depósito), e 15 deixa folga. Acima do
 * teto, as regras negam o lote (dividir em mais auditorias não ajuda: o depósito confere todas numa avaliação só). A
 * reposição se divide em operações de até 10 itens, e a transferência, de até 5.
 */
export const TETO_DO_ESTOQUE_DELTA = 15;

/** Diferença de estoque de uma operação (D-43, D-61): por variante, depósito e lote. */
export const ESTOQUE_DELTA = z.array(
  z.strictObject({ varianteId: ID, depositoId: ID, loteId: ID_OU_NULO, delta: z.int() }),
);

/**
 * `Empresas/{e}/Auditoria/{Entidade}-{id}-{versao}` (D-69, D-74): o outbox dos eventos, só criação. Na criação, o
 * `resumo`; na edição, só o que mudou (`alteracoes`, antes e depois). Os logs migrados (M013) usam
 * `{Entidade}-{id}-legado-{n}` e `versao: null`.
 */
export const ESQUEMA_DA_AUDITORIA = registroDeCriacao({
  entidade: texto(60),
  entidadeId: ID,
  lojaId: ID_OU_NULO,
  acao: texto(60),
  evento: z.nullable(texto(80)),
  versao: z.nullable(POSITIVO),
  appVersao: z.nullable(texto(80)),
  origem: enumAberto(ORIGENS_DA_AUDITORIA),
  resumo: texto(2000),
  alteracoes: z.nullable(z.record(z.string(), z.unknown())),
  estoqueDelta: z.nullable(ESTOQUE_DELTA),
  /**
   * Campo novo e opcional (ausente = `null`). O dia da venda (o do `registradaEm`, no fuso da loja) nas operações de venda (registro, edição e cancelamento,
   * que mexem no resumo desse dia, R-0128); `null` nas outras. O resumo e o uso do mês conferem a própria chave contra
   * ele (F6-T06.b).
   */
  dia: z.optional(z.nullable(DIA)),
});

/**
 * `Empresas/{e}/Configuracoes/alertas` (D-61): fontes de alerta, todas desligadas até o aviso existir. Na
 * `schemaVersao` 3 (F14-T06, E-27), o `estoqueMinimo` opcional, que liga o aviso de reposição; ausente = desligado.
 */
export const ESQUEMA_DOS_ALERTAS = entidadeEditavel(
  {
    validade: z.strictObject({ ativo: z.boolean(), diasAntecedencia: NAO_NEGATIVO }),
    estoqueMinimo: z.optional(z.strictObject({ ativo: z.boolean() })),
  },
  { versoes: [SCHEMA_VERSAO_V2, SCHEMA_VERSAO_DOS_ALERTAS] },
);

/** As conversões dos alertas: da 2 para a 3, só a versão muda, porque o `estoqueMinimo` é opcional (E-27). */
export const CONVERSOES_DOS_ALERTAS = {
  [SCHEMA_VERSAO_V2]: (dados: Dados): Dados => ({ ...dados, schemaVersao: SCHEMA_VERSAO_DOS_ALERTAS }),
} as const;
