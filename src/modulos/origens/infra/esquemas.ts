// Esquemas v2 das coleções das origens (F6-T01.b; D-34, D-60; plano §5.2; `03-modelo-dados-v2.md`).
// As declarações ficam em `../colecoes.ts`; o manifesto, em `../modulo.esquemas.ts`.

import { DIA, entidadeEditavel, enumAberto, ID, ID_OU_NULO, NOME, texto } from '@plataforma/infra/esquemas/base';

/** `Origens` (ex-`Eventos`, D-34), com os mesmos ids de hoje. `depositoId: null` = o padrão da loja. */
export const ESQUEMA_DA_ORIGEM = entidadeEditavel({ nome: NOME, nomeBusca: texto(200), depositoId: ID_OU_NULO });

/** `Edicoes` (D-60): reservada até o recurso ser ligado; os custos ficam em `Lancamentos`, com `edicaoId`. */
export const ESQUEMA_DA_EDICAO = entidadeEditavel({
  origemId: ID,
  nome: NOME,
  inicio: DIA,
  fim: DIA,
  situacao: enumAberto(['planejada', 'em_andamento', 'encerrada']),
  observacoes: texto(2000),
});
