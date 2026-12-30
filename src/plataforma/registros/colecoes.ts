// Declaração de coleções (F3-T08; D-72, D-73; plano §4.8). Cada coleção tem um dono e uma chave `escopo/Nome`;
// `Configuracoes` é declarada por documento (`escopo/Configuracoes/<id>`), cada documento pelo seu dono. Só
// `plataforma/tenancy/caminhos.ts` transforma uma declaração em caminho do Firestore, e só para coleções declaradas.
//
// Os módulos declaram com `declararColecao('escopo', 'Nome', …)` no `modulo.dados.ts`; o `check:caminhos` lê esse
// formato para saber os nomes que não podem aparecer fora das declarações (o teste dele confere que bate com isto).
import { criarRegistro, type Registro } from './registro';

/**
 * O esquema do documento gravado (F6-T01; `zod/mini` em `plataforma/infra/esquemas` e no `infra/` dos módulos), visto
 * daqui só pela validação, para o registro não depender da biblioteca.
 */
export interface EsquemaDaColecao {
  safeParse(dados: unknown): { readonly success: boolean };
}

/**
 * Os esquemas de uma coleção, no manifesto de esquemas do dono (F6-T01). Ficam fora da declaração: as declarações
 * entram na abertura do app (o registro de caminhos), e cada esquema só entra no bloco de quem o usa (D-79).
 */
export interface EsquemasDaColecao {
  readonly esquema: EsquemaDaColecao;
  /** Entidade versionada (D-75): cada escrita grava também `{id}/Versoes/{versao}`, com este esquema. */
  readonly esquemaDaVersao?: EsquemaDaColecao;
  /** A `schemaVersao` que o app grava nesta coleção (F14-T01, D-100); padrão: 2. */
  readonly versaoAtual?: number;
  /**
   * As conversões (upcasters, D-64) das versões antigas que ainda podem estar gravadas: `n` converte da versão `n`
   * para a `n + 1`, na leitura, antes do mapper (`plataforma/infra/esquemas/formato.ts`).
   */
  readonly conversoes?: Readonly<
    Record<number, (dados: Readonly<Record<string, unknown>>) => Readonly<Record<string, unknown>>>
  >;
}

/**
 * Manifesto de esquemas: chave da coleção (`chaveDaColecao`) → esquemas. Fica no `modulo.esquemas.ts` do dono, que só
 * scripts, testes e os formatos de leitura do app importam (D-79, D-100), montado por `criarManifestoDeEsquemas` a
 * partir das próprias declarações.
 */
export type ManifestoDeEsquemas = Readonly<Record<string, EsquemasDaColecao>>;

/** Onde a coleção fica (D-56, D-58): fora das empresas, na empresa ou na loja. */
export type EscopoDeColecao = 'global' | 'empresa' | 'loja';

export interface DeclaracaoDeColecao {
  readonly escopo: EscopoDeColecao;
  /** Nome no modelo v2, em PascalCase (plano §5.1). */
  readonly nome: string;
  /** Id do módulo dono, ou `plataforma`. */
  readonly dono: string;
  /** Só nas coleções declaradas por documento (`Configuracoes`, D-73): o id do documento. */
  readonly documento?: string;
  /** Nome da coleção no layout `raiz` (v1), quando é outro: `Eventos` para `Origens` (D-34). */
  readonly nomeNaRaiz?: string;
  /**
   * Entidade versionada (D-75): cada escrita grava também `{id}/Versoes/{versao}`. O `conferirEsquemas` exige que bata
   * com o `esquemaDaVersao` do manifesto, que a abertura do app não carrega (D-79).
   */
  readonly versionada?: true;
  /** Reservada para uma expansão (§2.6): declarada, sem esquema, e as regras negam tudo até o recurso existir. */
  readonly reservada?: true;
}

export function declararColecao(
  escopo: EscopoDeColecao,
  nome: string,
  extras: Omit<DeclaracaoDeColecao, 'escopo' | 'nome'>,
): DeclaracaoDeColecao {
  return { escopo, nome, ...extras };
}

/** `escopo/Nome`, ou `escopo/Nome/documento` na declaração por documento. */
export function chaveDaColecao(d: DeclaracaoDeColecao): string {
  return d.documento ? `${d.escopo}/${d.nome}/${d.documento}` : `${d.escopo}/${d.nome}`;
}

const PASCAL = /^[A-Z][A-Za-z0-9]*$/;

/** Confere as declarações (vazio = ok): nomes em PascalCase, dono e documento preenchidos, chave única. */
export function conferirColecoes(declaracoes: readonly DeclaracaoDeColecao[]): string[] {
  const problemas: string[] = [];
  const vistas = new Set<string>();
  for (const d of declaracoes) {
    const chave = chaveDaColecao(d);
    if (!PASCAL.test(d.nome)) problemas.push(`${chave}: nome fora do PascalCase`);
    if (d.nomeNaRaiz !== undefined && !PASCAL.test(d.nomeNaRaiz)) problemas.push(`${chave}: nomeNaRaiz inválido`);
    if (!d.dono) problemas.push(`${chave}: sem dono`);
    if (d.documento === '') problemas.push(`${chave}: documento vazio`);
    if (vistas.has(chave)) problemas.push(`${chave}: declarada mais de uma vez`);
    vistas.add(chave);
  }
  return problemas;
}

/** Monta o manifesto pelas declarações (a chave sai de `chaveDaColecao`); uma declaração repetida é erro. */
export function criarManifestoDeEsquemas(
  pares: readonly (readonly [DeclaracaoDeColecao, EsquemasDaColecao])[],
): ManifestoDeEsquemas {
  const manifesto: Record<string, EsquemasDaColecao> = {};
  for (const [d, esquemas] of pares) {
    const chave = chaveDaColecao(d);
    if (Object.hasOwn(manifesto, chave)) throw new Error(`${chave}: esquema declarado mais de uma vez`);
    manifesto[chave] = esquemas;
  }
  return Object.freeze(manifesto);
}

/**
 * Confere um manifesto de esquemas contra as declarações (vazio = ok): toda coleção não reservada tem esquema, uma
 * reservada não tem, todo esquema é de uma coleção declarada, e só a coleção `versionada` tem esquema de versão.
 */
export function conferirEsquemas(declaracoes: readonly DeclaracaoDeColecao[], esquemas: ManifestoDeEsquemas): string[] {
  const problemas: string[] = [];
  const declaradas = new Map(declaracoes.map((d) => [chaveDaColecao(d), d]));
  for (const [chave, d] of declaradas) {
    const tem = Object.hasOwn(esquemas, chave);
    if (d.reservada && tem) problemas.push(`${chave}: reservada não tem esquema`);
    if (!d.reservada && !tem) problemas.push(`${chave}: sem esquema`);
    const temDaVersao = esquemas[chave]?.esquemaDaVersao !== undefined;
    if (tem && d.versionada && !temDaVersao) problemas.push(`${chave}: versionada sem esquema da versão`);
    if (tem && !d.versionada && temDaVersao) problemas.push(`${chave}: esquema da versão sem ser versionada`);
  }
  for (const chave of Object.keys(esquemas)) {
    if (!declaradas.has(chave)) problemas.push(`${chave}: esquema de coleção não declarada`);
  }
  return problemas;
}

/** Monta o registro `plataforma.colecoes`, congelado, depois de conferir as declarações. */
export function criarRegistroDeColecoes(declaracoes: readonly DeclaracaoDeColecao[]): Registro<DeclaracaoDeColecao> {
  const problemas = conferirColecoes(declaracoes);
  if (problemas.length) throw new Error(`Coleções declaradas com problema:\n- ${problemas.join('\n- ')}`);
  const registro = criarRegistro<DeclaracaoDeColecao>('plataforma.colecoes');
  for (const d of declaracoes) registro.registrar(chaveDaColecao(d), d);
  return registro.congelar();
}
