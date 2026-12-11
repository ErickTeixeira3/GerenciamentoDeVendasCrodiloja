// Definição de módulo (F2-T14; D-62, D-72, D-73; plano §4.8). O `app/modulos.ts` lista os módulos e a raiz de
// composição monta os registros a partir deles. A parte de dados (coleções, schemas, ações, recursos, regras e
// migrações) e a de interface (rotas, menu, slots e textos) ficam em arquivos separados (`modulo.dados.ts` e
// `modulo.ui.ts`, D-72); aqui está o contrato comum que as duas compartilham, conferido na montagem.
import type { IdentidadeDoEvento } from '../dominio/eventos';
import type { DeclaracaoDeColecao } from './colecoes';

export interface ModuloDef {
  /** Igual ao nome da pasta em `src/modulos/`. */
  readonly id: string;
  /** Módulos de que este depende (o grafo do plano §4.3; o `check:dependencias` confere os imports). */
  readonly dependeDe: readonly string[];
  /** Recurso do plano que liga o módulo; ausente = sempre ligado (D-59). */
  readonly requerRecurso?: string;
}

/**
 * Parte de dados do módulo (`modulo.dados.ts`, D-72): sem React, carregável pelos scripts. Começa com as coleções
 * (F3-T08) e os eventos (F3-T10); ações, recursos, trecho das regras e migrações entram nas tarefas que os usam (F4-T08, F6).
 */
export interface ModuloDadosDef extends ModuloDef {
  readonly colecoes: readonly DeclaracaoDeColecao[];
  /** Eventos de domínio que o módulo grava (F3-T10, D-69); ausente = nenhum. */
  readonly eventos?: readonly IdentidadeDoEvento[];
  /** Ações do módulo (F4-T08.c, D-47): id → grupo de permissão de `plataforma/acesso`; ausente = nenhuma. */
  readonly acoes?: Readonly<Record<string, { readonly grupo: string; readonly exigeSegundoFator?: boolean }>>;
}

/**
 * Confere a lista de módulos: ids únicos e não vazios, dependências declaradas e sem ciclo. Devolve os problemas
 * (vazio = ok), como o `conferirContrato` dos registros.
 */
export function conferirModulos(modulos: readonly ModuloDef[]): string[] {
  const problemas: string[] = [];
  const porId = new Map<string, ModuloDef>();
  for (const m of modulos) {
    if (!m.id) problemas.push('módulo sem id');
    else if (porId.has(m.id)) problemas.push(`${m.id}: repetido`);
    else porId.set(m.id, m);
  }
  for (const m of porId.values()) {
    for (const d of m.dependeDe) if (!porId.has(d)) problemas.push(`${m.id}: depende de ${d}, que não existe`);
  }
  const estado = new Map<string, 'visitando' | 'feito'>();
  const visitar = (id: string, caminho: string[]): void => {
    if (estado.get(id) === 'feito') return;
    if (estado.get(id) === 'visitando') {
      problemas.push(`ciclo: ${[...caminho.slice(caminho.indexOf(id)), id].join(' → ')}`);
      return;
    }
    estado.set(id, 'visitando');
    for (const d of (porId.get(id) as ModuloDef).dependeDe) if (porId.has(d)) visitar(d, [...caminho, id]);
    estado.set(id, 'feito');
  };
  for (const id of porId.keys()) visitar(id, []);
  return problemas;
}

/** Os módulos numa ordem em que cada um vem depois das suas dependências (para montar os registros). */
export function ordenarModulos<M extends ModuloDef>(modulos: readonly M[]): M[] {
  const porId = new Map(modulos.map((m) => [m.id, m]));
  const ordem: M[] = [];
  const vistos = new Set<string>();
  const visitar = (m: M) => {
    if (vistos.has(m.id)) return;
    vistos.add(m.id);
    for (const d of m.dependeDe) {
      const dep = porId.get(d);
      if (dep) visitar(dep);
    }
    ordem.push(m);
  };
  for (const m of modulos) visitar(m);
  return ordem;
}
