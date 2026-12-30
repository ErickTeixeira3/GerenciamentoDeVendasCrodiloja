// As coleções da própria plataforma (F4-T03.d; F6-T01.a; D-44, D-56 a D-59, D-61, D-69, D-73; plano §4.8 e §5.2):
// as globais, as da empresa que não são de nenhum módulo e a lista das reservadas até o módulo dono nascer (§2.6). Os
// esquemas ficam no manifesto `ESQUEMAS_DA_PLATAFORMA` (`plataforma/infra/esquemas/plataforma.ts`), fora daqui, para
// não entrarem na abertura do app (D-79). Só `app/` e `scripts/` importam este arquivo; a infra recebe as chaves pela
// raiz de composição.
import { declararColecao, type DeclaracaoDeColecao } from './registros/colecoes';

const dono = 'plataforma';

// ——— Globais (fora das empresas, plano §5.1) ———
export const COLECAO_DO_SISTEMA = declararColecao('global', 'Sistema', { dono });
export const COLECAO_DE_PLANOS = declararColecao('global', 'Planos', { dono, versionada: true });
export const COLECAO_DE_USUARIOS = declararColecao('global', 'Usuarios', { dono });
export const COLECAO_DE_ERROS = declararColecao('global', 'ErrosApp', { dono });
export const COLECAO_DE_MIGRACOES = declararColecao('global', 'Migracoes', { dono });
/** `Empresas/{empresaId}`: o documento da empresa; as coleções dela ficam abaixo (escopo `empresa`). */
export const COLECAO_DE_EMPRESAS = declararColecao('global', 'Empresas', { dono });

// ——— Da empresa ———
export const COLECAO_DE_LOJAS = declararColecao('empresa', 'Lojas', { dono });
export const COLECAO_DE_MEMBROS = declararColecao('empresa', 'Membros', { dono });
export const COLECAO_DE_CONVITES = declararColecao('empresa', 'Convites', { dono });
/** `Uso/atual` (os cadastros com limite) e `Uso/{AAAA-MM}` (as vendas do mês): dois formatos, duas declarações. */
export const COLECAO_DO_USO_ATUAL = declararColecao('empresa', 'Uso', { dono, documento: 'atual' });
export const COLECAO_DO_USO_DO_MES = declararColecao('empresa', 'Uso', { dono });
export const COLECAO_DE_AUDITORIA = declararColecao('empresa', 'Auditoria', { dono });
export const COLECAO_DOS_ALERTAS = declararColecao('empresa', 'Configuracoes', { dono, documento: 'alertas' });
/**
 * A `schemaVersao` da configuração dos alertas que o app lê (F14-T06, E-27; D-64): a 3 traz o `estoqueMinimo`,
 * opcional, para ligar o aviso de reposição como o da validade. O app grava a 2 até o aviso ser construído.
 */
export const SCHEMA_VERSAO_DOS_ALERTAS = 3;

// ——— Reservadas (§2.6, D-65): declaradas, sem esquema; as regras negam tudo até o recurso existir ———
export const COLECOES_RESERVADAS: readonly DeclaracaoDeColecao[] = [
  declararColecao('empresa', 'Clientes', { dono, reservada: true }),
  declararColecao('empresa', 'Fornecedores', { dono, reservada: true }),
  declararColecao('empresa', 'Lancamentos', { dono, reservada: true }),
  declararColecao('empresa', 'Papeis', { dono, reservada: true }),
  declararColecao('empresa', 'Inventarios', { dono, reservada: true }),
  declararColecao('loja', 'Caixas', { dono, reservada: true }),
];

/** O id do documento de configuração do app em `Sistema` (D-44). */
export const DOCUMENTO_DO_APP = 'app';

export const COLECOES_DA_PLATAFORMA: readonly DeclaracaoDeColecao[] = [
  COLECAO_DO_SISTEMA,
  COLECAO_DE_PLANOS,
  COLECAO_DE_USUARIOS,
  COLECAO_DE_ERROS,
  COLECAO_DE_MIGRACOES,
  COLECAO_DE_EMPRESAS,
  COLECAO_DE_LOJAS,
  COLECAO_DE_MEMBROS,
  COLECAO_DE_CONVITES,
  COLECAO_DO_USO_ATUAL,
  COLECAO_DO_USO_DO_MES,
  COLECAO_DE_AUDITORIA,
  COLECAO_DOS_ALERTAS,
  ...COLECOES_RESERVADAS,
];
