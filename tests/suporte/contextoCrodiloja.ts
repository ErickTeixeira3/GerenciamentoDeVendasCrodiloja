// A empresa e a loja da Crodiloja (`Empresas/crodiloja/Lojas/principal`), para os testes que usam os dados dela
// (F15-T05.g, AF-77: só os testes a usavam, e ela saiu da `infra`).
import type { ContextoDeTenancy } from '@plataforma/tenancy/caminhos';

export const CONTEXTO_CRODILOJA: ContextoDeTenancy = Object.freeze({ empresaId: 'crodiloja', lojaId: 'principal' });
