// Todos os manifestos de esquemas v2 (F6-T01.b; D-72, D-79): o da plataforma e o de cada módulo de dados, pelo id do
// dono. Lido pelo `audit:schema` (F6-T04), pelo gerador de regras (F6-T06.b) e pelos testes. Fica em `scripts/`
// porque o app não importa os manifestos (regra `manifesto-de-esquemas-fora-do-app`). Um módulo de dados novo entra
// aqui junto com o `modulo.esquemas.ts` dele; o teste `tests/unidade/esquemas.test.ts` confere que nenhum ficou de fora.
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
