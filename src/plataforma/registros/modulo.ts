// Definição de módulo (F2-T14; D-62, D-72, D-73; plano §4.8). O `app/modulos.ts` lista os módulos e a raiz de
// composição monta os registros a partir deles. A parte de dados (coleções, schemas, ações, recursos, regras e
// migrações) e a de interface (rotas, menu, slots e textos) ficam em arquivos separados (`modulo.dados.ts` e
// `modulo.ui.ts`, D-72); aqui está o contrato comum que as duas compartilham, conferido na montagem.
import type { IdentidadeDoEvento } from '../dominio/eventos';
import type { DeclaracaoDeColecao } from './colecoes';
import type { Inicializador } from './inicializadores';
import { criarPontosDeSlot, type Contribuicao, type PontosDeSlot } from './slots';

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
  /** Inicializadores de empresa e loja declarados pelo módulo (F8-T09; D-73). */
  readonly inicializadores?: readonly Inicializador[];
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

/**
 * Uma seção do app (F4-T08.b; D-62, D-72): a rota `/e/{empresa}/l/{loja}/{id}` e o item do menu. O componente
 * (`Componente`) fica genérico porque os registros não conhecem o React; o `app/` o fixa.
 */
export interface SecaoDef<Componente = unknown> {
  /** O trecho da URL; único entre os módulos. */
  readonly id: string;
  /** A chave do rótulo no catálogo de textos. */
  readonly rotulo: string;
  /** Posição no menu (menor primeiro); a 1ª seção é a inicial. */
  readonly ordem: number;
  readonly icone: Componente;
  /** Ações aceitas para exibir/acessar esta seção (qualquer uma basta; ausente = todos, F8-T03). */
  readonly acoesQualquer?: readonly string[];
  /** Se `true`, visível apenas ao admin da plataforma (F8-T12). */
  readonly soAdmin?: boolean;
  /**
   * Recurso do plano que liga a seção (D-59); ausente = o do módulo, ou sempre ligada. Na montagem, a seção herda o
   * recurso do módulo (F14-T02.c).
   */
  readonly requerRecurso?: string;
  /** A tela, que lê a sessão sozinha; ausente = `carregarTela`. As sub-rotas da seção são as abas (`AbaDef`). */
  readonly Tela?: Componente;
  /**
   * A tela carregada sob demanda, num bloco próprio (F5-T03.b2): o `app/` a carrega com a recarga depois de um deploy
   * e a baixa logo depois do login, para abrir sem rede. Lê a sessão sozinha, como a `Tela`.
   */
  readonly carregarTela?: () => Promise<{ readonly default: Componente }>;
}

/**
 * Uma aba de uma seção (F5-T05.a; D-62, D-73; plano §4.8): a tela de uma sub-rota, declarada pelo módulo que a desenha.
 * Uma seção pode ter abas de módulos diferentes (Produtos: catálogo e estoque; Preços: precificação, promoções e
 * pagamentos); a tela da seção desenha a barra de abas e o conteúdo da ativa, pelo que o `app/` lhe dá.
 */
export interface AbaDef<Componente = unknown> {
  /** O id da seção. */
  readonly secao: string;
  /** O trecho da URL, que vira uma sub-rota da seção. */
  readonly sub: string;
  /** Posição na barra (menor primeiro). */
  readonly ordem: number;
  /** A chave do rótulo no catálogo de textos. */
  readonly rotulo: string;
  readonly icone?: Componente;
  /** A coleção da sessão cujo tamanho aparece no rótulo ("Produtos (12)"); ausente = sem contagem. */
  readonly contagem?: string;
  /** Ações aceitas para exibir/acessar esta aba (qualquer uma basta; ausente = todos, F8-T03). */
  readonly acoesQualquer?: readonly string[];
  /** Recurso do plano que liga a aba (D-59); ausente = o do módulo que a declara, ou sempre ligada (F14-T02.c). */
  readonly requerRecurso?: string;
  /** A tela da aba, carregada sob demanda; lê a sessão sozinha. */
  readonly carregarTela: () => Promise<{ readonly default: Componente }>;
}

export interface ContribuicaoDeSlot<SlotComp = unknown> {
  readonly slot: string;
  readonly contribuicao: Contribuicao<SlotComp>;
  /** Carrega o bloco sob demanda antes de ser aberto, para funcionar sem rede (F4-T04 / F7-T08). */
  readonly precarregar?: () => Promise<unknown>;
}

/** Parte de interface do módulo (`modulo.ui.ts`, D-72): seções, abas e slots. */
export interface ModuloUiDef<Componente = unknown, SlotComp = never> {
  /** O mesmo id da parte de dados. */
  readonly id: string;
  /** O mesmo recurso da parte de dados (`conferirPartesDeUi`); as seções e as abas do módulo o herdam (F14-T02.c). */
  readonly requerRecurso?: string;
  readonly secoes: readonly SecaoDef<Componente>[];
  /** Abas de seções (deste ou de outro módulo abaixo dele). */
  readonly abas?: readonly AbaDef<Componente>[];
  /** Slots declarados pelas telas deste módulo (`F7-T08`, D-73). */
  readonly slots?: readonly string[];
  /** Componentes contribuídos para slots declarados por outros módulos (`F7-T08`, D-73). */
  readonly contribuicoesDeSlot?: readonly ContribuicaoDeSlot<SlotComp>[];
}

/**
 * Confere as partes de interface contra as de dados (F14-T02.c; D-59, D-72): cada parte de interface tem a de dados do
 * mesmo id, com o mesmo `requerRecurso`, para a tela não aparecer com o módulo desligado. Devolve os problemas (vazio = ok).
 */
export function conferirPartesDeUi(
  dados: readonly ModuloDef[],
  ui: readonly Pick<ModuloUiDef, 'id' | 'requerRecurso'>[],
): string[] {
  const porId = new Map(dados.map((m) => [m.id, m]));
  return ui.flatMap((m) => {
    const dadosDoModulo = porId.get(m.id);
    if (!dadosDoModulo) return [`${m.id}: parte de interface sem a parte de dados`];
    if (dadosDoModulo.requerRecurso === m.requerRecurso) return [];
    const nome = (r: string | undefined) => r ?? 'nenhum';
    return [
      `${m.id}: a parte de interface pede o recurso "${nome(m.requerRecurso)}", e a de dados "${nome(dadosDoModulo.requerRecurso)}"`,
    ];
  });
}

/**
 * O recurso de uma seção ou aba, herdado do módulo (F14-T02.c). Os dois diferentes é erro na montagem: um campo só não
 * pede os dois, e ignorar um deles mostraria a tela com o recurso desligado.
 */
function comRecursoDoModulo<T extends { readonly requerRecurso?: string }>(
  item: T,
  modulo: { readonly id: string; readonly requerRecurso?: string },
  onde: string,
): T {
  const proprio = item.requerRecurso;
  const doModulo = modulo.requerRecurso;
  if (doModulo === undefined || proprio === doModulo) return item;
  if (proprio !== undefined) {
    throw new Error(`${onde} pede o recurso "${proprio}", e o módulo "${modulo.id}" pede "${doModulo}"`);
  }
  return { ...item, requerRecurso: doModulo };
}

/** As seções dos módulos, na ordem do menu, com o recurso do módulo; id repetido é erro na montagem. */
export function montarSecoes<C>(modulos: readonly ModuloUiDef<C, unknown>[]): SecaoDef<C>[] {
  const secoes = modulos.flatMap((m) => m.secoes.map((s) => comRecursoDoModulo(s, m, `Seção "${s.id}"`)));
  const vistos = new Set<string>();
  for (const s of secoes) {
    if (vistos.has(s.id)) throw new Error(`Seção com id repetido: "${s.id}"`);
    vistos.add(s.id);
  }
  return [...secoes].sort((a, b) => a.ordem - b.ordem);
}

/**
 * As abas dos módulos, por seção e na ordem da barra (F5-T05.a), com o recurso do módulo (F14-T02.c). Erro na montagem:
 * aba de seção que não existe ou a mesma sub declarada duas vezes.
 */
export function montarAbas<C>(
  modulos: readonly ModuloUiDef<C, unknown>[],
  secoes: readonly SecaoDef<C>[],
): ReadonlyMap<string, readonly AbaDef<C>[]> {
  const porSecao = new Map<string, AbaDef<C>[]>();
  const abas = modulos.flatMap((m) => (m.abas ?? []).map((a) => comRecursoDoModulo(a, m, `Aba "${a.secao}/${a.sub}"`)));
  for (const aba of abas) {
    if (!secoes.some((s) => s.id === aba.secao)) throw new Error(`Aba de seção desconhecida: "${aba.secao}"`);
    const lista = porSecao.get(aba.secao) ?? [];
    if (lista.some((a) => a.sub === aba.sub)) throw new Error(`Aba repetida: "${aba.secao}/${aba.sub}"`);
    porSecao.set(aba.secao, [...lista, aba]);
  }
  return new Map([...porSecao].map(([secao, abas]) => [secao, [...abas].sort((a, b) => a.ordem - b.ordem)]));
}

/** Junta os slots declarados e as contribuições dos módulos (`F7-T08`, D-73); slot ou id repetido é erro. */
export function montarSlots<C>(
  modulos: readonly {
    readonly slots?: readonly string[];
    readonly contribuicoesDeSlot?: readonly ContribuicaoDeSlot<C>[];
  }[],
): PontosDeSlot<C> {
  const declarados: string[] = [];
  for (const s of modulos.flatMap((m) => m.slots ?? [])) {
    if (declarados.includes(s)) throw new Error(`Slot com nome repetido: "${s}"`);
    declarados.push(s);
  }
  const pontos = criarPontosDeSlot<C>('ui', declarados);
  for (const item of modulos.flatMap((m) => m.contribuicoesDeSlot ?? [])) {
    pontos.contribuir(item.slot, item.contribuicao);
  }
  return pontos.congelar();
}
