// Módulos ativos (F3-T08; D-62, D-72; plano §4.2 e §4.8). Por ora, só a parte de dados: as coleções que cada
// módulo declara. A F4-T08 acrescenta a parte de interface (rotas, menus e slots) de cada um.
import { DADOS_DO_ADMIN } from '@modulos/admin/modulo.dados';
import { DADOS_DO_CATALOGO } from '@modulos/catalogo/modulo.dados';
import { DADOS_DA_EMPRESA } from '@modulos/empresa/modulo.dados';
import { DADOS_DA_EQUIPE } from '@modulos/equipe/modulo.dados';
import { DADOS_DO_ESTOQUE } from '@modulos/estoque/modulo.dados';
import { DADOS_DAS_ORIGENS } from '@modulos/origens/modulo.dados';
import { DADOS_DE_PAGAMENTOS } from '@modulos/pagamentos/modulo.dados';
import { DADOS_DA_PRECIFICACAO } from '@modulos/precificacao/modulo.dados';
import { DADOS_DAS_PROMOCOES } from '@modulos/promocoes/modulo.dados';
import { DADOS_DE_VENDAS } from '@modulos/vendas/modulo.dados';
import { DADOS_DE_RELATORIOS } from '@modulos/relatorios/modulo.dados';
import { ACOES_DA_PLATAFORMA, montarAcoes } from '@plataforma/acesso/acesso';
import { COLECOES_DA_PLATAFORMA } from '@plataforma/modulo.dados';
import type { DeclaracaoDeColecao } from '@plataforma/registros/colecoes';
import type { IdentidadeDoEvento } from '@plataforma/dominio/eventos';
import { criarInicializadores, type Inicializador } from '@plataforma/registros/inicializadores';
import type { ModuloDadosDef } from '@plataforma/registros/modulo';
import type { Registro } from '@plataforma/registros/registro';

export const MODULOS_DE_DADOS: readonly ModuloDadosDef[] = [
  DADOS_DO_CATALOGO,
  DADOS_DE_PAGAMENTOS,
  DADOS_DA_EQUIPE,
  DADOS_DA_EMPRESA,
  DADOS_DO_ESTOQUE,
  DADOS_DAS_ORIGENS,
  DADOS_DAS_PROMOCOES,
  DADOS_DA_PRECIFICACAO,
  DADOS_DE_VENDAS,
  DADOS_DE_RELATORIOS,
  DADOS_DO_ADMIN,
];

// A raiz de composição deriva tudo de uma lista de módulos (F4-T08.d): a do app, ou a do teste de extensibilidade
// (`tests/extensao/`), que acrescenta um módulo sem editar `modulos/`.

/** As coleções da plataforma (desde a F4-T03.d, `Sistema`; as outras na F6-T01) e as dos módulos. */
export const colecoesDosModulos = (modulos: readonly ModuloDadosDef[]): readonly DeclaracaoDeColecao[] => [
  ...COLECOES_DA_PLATAFORMA,
  ...modulos.flatMap((m) => m.colecoes),
];

/** Os eventos de domínio declarados pelos módulos (F3-T10). */
export const eventosDosModulos = (modulos: readonly ModuloDadosDef[]): readonly IdentidadeDoEvento[] =>
  modulos.flatMap((m) => m.eventos ?? []);

/** As ações da plataforma e as dos módulos (F4-T08.c, D-47), num registro congelado. */
export const acoesDosModulos = (modulos: readonly ModuloDadosDef[]) =>
  montarAcoes(ACOES_DA_PLATAFORMA, ...modulos.map((m) => m.acoes ?? {})).congelar();

/** Os inicializadores de empresa e loja declarados pelos módulos (F8-T09; D-73). */
export function inicializadoresDosModulos(modulos: readonly ModuloDadosDef[]): Registro<Inicializador> {
  const reg = criarInicializadores();
  for (const m of modulos) {
    for (const [i, init] of (m.inicializadores ?? []).entries()) reg.registrar(`${m.id}.${init.escopo}.${i}`, init);
  }
  return reg.congelar();
}

export const COLECOES_DECLARADAS = colecoesDosModulos(MODULOS_DE_DADOS);
export const EVENTOS_DECLARADOS = eventosDosModulos(MODULOS_DE_DADOS);
/** A sessão pergunta "pode?" por este registro. */
export const ACOES_DECLARADAS = acoesDosModulos(MODULOS_DE_DADOS);
export const INICIALIZADORES_DECLARADOS = inicializadoresDosModulos(MODULOS_DE_DADOS);
