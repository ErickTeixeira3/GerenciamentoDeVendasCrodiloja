// Firestore simulado na API REST, só com as leituras que o backup usa (F15-T02): documento, coleção (com os ausentes),
// subcoleções, consulta por carimbo com cursor e contagem. Em memória, sem rede e sem dado real.
export interface DocRest {
  readonly name: string;
  readonly fields: Record<string, any>;
  readonly createTime: string;
  readonly updateTime: string;
}

export const RAIZ_REST = 'https://firestore.googleapis.com/v1/projects/crodiloja-599eb/databases/(default)';
const NOME = 'projects/crodiloja-599eb/databases/(default)/documents/';

export const carimbo = (iso: string) => ({ timestampValue: iso });

/** Um documento com o carimbo no campo indicado (`null`: sem carimbo, como parte da raiz v1). */
export function docRest(
  caminho: string,
  em: string,
  campos: Record<string, unknown> = {},
  campo: 'atualizadoEm' | 'em' | null = 'atualizadoEm',
): DocRest {
  return {
    name: `${NOME}${caminho}`,
    fields: { ...campos, ...(campo ? { [campo]: carimbo(em) } : {}) },
    createTime: em,
    updateTime: em,
  };
}

/** O servidor simulado. `gravar` cria ou substitui, `apagar` tira, e `chamadas` guarda o que foi pedido. */
export function criarFirestoreRest(iniciais: readonly DocRest[] = []) {
  const docs = new Map<string, DocRest>();
  const chamadas: string[] = [];
  const falhar = new Set<string>();
  const caminhoDe = (nome: string) => nome.slice(NOME.length);
  const gravar = (...novos: DocRest[]) => {
    for (const d of novos) docs.set(caminhoDe(d.name), d);
  };
  gravar(...iniciais);

  const emOrdem = () => [...docs.keys()].sort((a, b) => (a < b ? -1 : 1));
  /** Os ids logo abaixo de um prefixo: documentos de uma coleção, ou coleções de um documento. */
  const idsAbaixo = (prefixo: string) => [
    ...new Set(
      emOrdem()
        .filter((c) => c.startsWith(prefixo))
        .map((c) => c.slice(prefixo.length).split('/')[0]!),
    ),
  ];
  const daColecao = (colecao: string) =>
    emOrdem()
      .filter((c) => c.startsWith(`${colecao}/`) && !c.slice(colecao.length + 1).includes('/'))
      .map((c) => docs.get(c)!);

  async function ler(metodo: string, url: string, corpo?: any): Promise<{ status: number; json: any }> {
    if (!url.startsWith(`${RAIZ_REST}/documents`)) return { status: 400, json: null };
    const [bruto = '', busca = ''] = url.slice(`${RAIZ_REST}/documents`.length).split('?');
    const [codificado = '', operacao] = bruto.split(':');
    const caminho = codificado.split('/').filter(Boolean).map(decodeURIComponent).join('/');
    chamadas.push(`${operacao ?? metodo} ${caminho}`);
    if (falhar.has(caminho)) return { status: 503, json: { error: { message: 'fora do ar' } } };
    const parametros = new URLSearchParams(busca);

    if (operacao === 'listCollectionIds')
      return { status: 200, json: { collectionIds: idsAbaixo(caminho ? `${caminho}/` : '') } };
    if (operacao === 'runQuery') {
      const q = corpo.structuredQuery;
      const { field, value } = q.where.fieldFilter;
      const campo: string = field.fieldPath;
      const chave = (d: DocRest) => `${d.fields[campo]?.timestampValue}|${d.name}`;
      const cursor = q.startAt ? `${q.startAt.values[0].timestampValue}|${q.startAt.values[1].referenceValue}` : '';
      const achados = daColecao([caminho, q.from[0].collectionId].filter(Boolean).join('/'))
        .filter((d) => d.fields[campo]?.timestampValue >= value.timestampValue && chave(d) > cursor)
        .sort((a, b) => (chave(a) < chave(b) ? -1 : 1))
        .slice(0, q.limit);
      const json = achados.length
        ? achados.map((document) => ({ document, readTime: 'agora' }))
        : [{ readTime: 'agora' }];
      return { status: 200, json };
    }
    if (operacao === 'runAggregationQuery') {
      const de = corpo.structuredAggregationQuery.structuredQuery.from[0].collectionId;
      const n = daColecao([caminho, de].filter(Boolean).join('/')).length;
      return { status: 200, json: [{ result: { aggregateFields: { n: { integerValue: String(n) } } } }] };
    }
    if (caminho.split('/').length % 2 === 0) {
      const d = docs.get(caminho);
      return d ? { status: 200, json: d } : { status: 404, json: null };
    }
    const todos = idsAbaixo(`${caminho}/`).map(
      (id) => docs.get(`${caminho}/${id}`) ?? { name: `${NOME}${caminho}/${id}` },
    );
    const inicio = Number(parametros.get('pageToken') ?? 0);
    const fim = inicio + Number(parametros.get('pageSize'));
    return {
      status: 200,
      json: { documents: todos.slice(inicio, fim), ...(fim < todos.length ? { nextPageToken: String(fim) } : {}) },
    };
  }

  return {
    ler,
    gravar,
    apagar: (caminho: string) => void docs.delete(caminho),
    /** As leituras deste caminho passam a responder 503. */
    falharEm: (caminho: string) => void falhar.add(caminho),
    chamadas,
  };
}
