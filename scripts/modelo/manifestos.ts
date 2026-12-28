// Todos os manifestos de esquemas v2 (F6-T01.b; D-72, D-79): o da plataforma e o de cada módulo de dados, pelo id do
// dono. Lido pelo `audit:schema` (F6-T04), pelo gerador de regras (F6-T06.b) e pelos testes. Desde a F14-T01 (D-100),
// a lista fica no app (`src/app/formatosDasColecoes.ts`), que confere cada documento lido pelo mesmo esquema; este
// arquivo só a repassa aos scripts.
export { MANIFESTOS_POR_DONO, TODOS_OS_ESQUEMAS } from '@app/formatosDasColecoes';
