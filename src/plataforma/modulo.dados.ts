// As coleções da própria plataforma (F4-T03.d; D-44, D-73). Por ora, só `Sistema` (global), com o documento `app`:
// a versão mínima do app, lida pelo VersionGate. As outras globais (`Planos`, `Empresas`…) entram na F6-T01.
// Só `app/` importa este arquivo; a infra recebe a chave pela raiz de composição.
import { declararColecao, type DeclaracaoDeColecao } from './registros/colecoes';

export const COLECAO_DO_SISTEMA = declararColecao('global', 'Sistema', { dono: 'plataforma' });

/** O id do documento de configuração do app em `Sistema` (D-44). */
export const DOCUMENTO_DO_APP = 'app';

export const COLECOES_DA_PLATAFORMA: readonly DeclaracaoDeColecao[] = [COLECAO_DO_SISTEMA];
