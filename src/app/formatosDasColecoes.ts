// Os formatos de leitura de todas as coleções (F14-T01; AF-26, D-79, D-100): o manifesto de esquemas da plataforma e
// o de cada módulo de dados, pelo id do dono, e o formato de cada coleção (esquema, `schemaVersao` atual e conversões).
// É o único arquivo do app que importa os manifestos (regra `manifesto-de-esquemas-fora-do-app`): entra no bloco de
// depois do login, com a composição. Os scripts (`audit:schema`, gerador de regras) leem a mesma lista
// (`scripts/modelo/manifestos.ts`). Um módulo de dados novo entra aqui junto com o `modulo.esquemas.ts` dele; o teste
// `tests/unidade/esquemas.test.ts` confere que nenhum ficou de fora.
import { ESQUEMAS_DO_ADMIN } from '@modulos/admin/modulo.esquemas';
import { ESQUEMAS_DO_CATALOGO } from '@modulos/catalogo/modulo.esquemas';
import { ESQUEMAS_DA_EMPRESA } from '@modulos/empresa/modulo.esquemas';
import { ESQUEMAS_DA_EQUIPE } from '@modulos/equipe/modulo.esquemas';
import { ESQUEMAS_DO_ESTOQUE } from '@modulos/estoque/modulo.esquemas';
import { ESQUEMAS_DAS_ORIGENS } from '@modulos/origens/modulo.esquemas';
import { ESQUEMAS_DE_PAGAMENTOS } from '@modulos/pagamentos/modulo.esquemas';
import { ESQUEMAS_DA_PRECIFICACAO } from '@modulos/precificacao/modulo.esquemas';
import { ESQUEMAS_DAS_PROMOCOES } from '@modulos/promocoes/modulo.esquemas';
import { ESQUEMAS_DE_RELATORIOS } from '@modulos/relatorios/modulo.esquemas';
import { ESQUEMAS_DE_VENDAS } from '@modulos/vendas/modulo.esquemas';
import { formatoDeLeitura, type FormatoDeLeitura } from '@plataforma/infra/esquemas/formato';
import { ESQUEMAS_DA_PLATAFORMA } from '@plataforma/modulo.esquemas';
import type { ManifestoDeEsquemas } from '@plataforma/registros/colecoes';

/** Manifesto de cada dono: `plataforma` e o id de cada módulo de dados. */
export const MANIFESTOS_POR_DONO: Readonly<Record<string, ManifestoDeEsquemas>> = {
  plataforma: ESQUEMAS_DA_PLATAFORMA,
  admin: ESQUEMAS_DO_ADMIN,
  catalogo: ESQUEMAS_DO_CATALOGO,
  empresa: ESQUEMAS_DA_EMPRESA,
  equipe: ESQUEMAS_DA_EQUIPE,
  estoque: ESQUEMAS_DO_ESTOQUE,
  origens: ESQUEMAS_DAS_ORIGENS,
  pagamentos: ESQUEMAS_DE_PAGAMENTOS,
  precificacao: ESQUEMAS_DA_PRECIFICACAO,
  promocoes: ESQUEMAS_DAS_PROMOCOES,
  relatorios: ESQUEMAS_DE_RELATORIOS,
  vendas: ESQUEMAS_DE_VENDAS,
};

/** Todos os esquemas, pela chave da coleção (`chaveDaColecao`). */
export const TODOS_OS_ESQUEMAS: ManifestoDeEsquemas = Object.freeze(
  Object.assign({}, ...Object.values(MANIFESTOS_POR_DONO)) as ManifestoDeEsquemas,
);

/** O formato de leitura de cada coleção, pela chave (`plataforma/infra/leituraConferida.ts`). */
export const FORMATOS_DAS_COLECOES: Readonly<Record<string, FormatoDeLeitura>> = Object.freeze(
  Object.fromEntries(Object.entries(TODOS_OS_ESQUEMAS).map(([chave, e]) => [chave, formatoDeLeitura(chave, e)])),
);
