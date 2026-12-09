// Declaração de coleções (F3-T08; D-72, D-73; plano §4.8). Cada coleção tem um dono e uma chave `escopo/Nome`;
// `Configuracoes` é declarada por documento (`escopo/Configuracoes/<id>`), cada documento pelo seu dono. Só
// `plataforma/tenancy/caminhos.ts` transforma uma declaração em caminho do Firestore, e só para coleções declaradas.
//
// Os módulos declaram com `declararColecao('escopo', 'Nome', …)` no `modulo.dados.ts`; o `check:caminhos` lê esse
// formato para saber os nomes que não podem aparecer fora das declarações (o teste dele confere que bate com isto).
import { criarRegistro, type Registro } from './registro';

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

/** Monta o registro `plataforma.colecoes`, congelado, depois de conferir as declarações. */
export function criarRegistroDeColecoes(declaracoes: readonly DeclaracaoDeColecao[]): Registro<DeclaracaoDeColecao> {
  const problemas = conferirColecoes(declaracoes);
  if (problemas.length) throw new Error(`Coleções declaradas com problema:\n- ${problemas.join('\n- ')}`);
  const registro = criarRegistro<DeclaracaoDeColecao>('plataforma.colecoes');
  for (const d of declaracoes) registro.registrar(chaveDaColecao(d), d);
  return registro.congelar();
}
