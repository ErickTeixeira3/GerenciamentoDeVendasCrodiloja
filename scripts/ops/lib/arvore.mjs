// Leitura da árvore do Firestore para o backup (F15-T02; D-78, plano §3.4): completa, só do que mudou desde um backup
// anterior (incremental) ou de uma empresa só. Só usa operações da lista fechada de `leitura.mjs`.
//
// O incremental parte de um backup anterior e devolve a árvore inteira de agora, então o resultado é lido, auditado e
// restaurado como um backup completo. Em cada coleção:
// - lê os documentos com o carimbo (`atualizadoEm`, ou `em` nas coleções só de inclusão) a partir do corte;
// - confere a contagem com `count()`. Se não bater (um documento apagado, ou gravado sem carimbo), relê a coleção;
// - uma coleção sem carimbo em todos os documentos (parte da raiz v1) é relida inteira;
// - lista as subcoleções do que mudou, das empresas e das lojas. As dos outros documentos vêm do backup anterior.
//   As `Versoes` só mudam junto com a entidade (D-75), e nenhuma outra coleção fica abaixo de um documento comum.
//
// O que ele não vê: um documento regravado com o carimbo antigo, o que só um script faz (uma migração ou o
// `ops:restaurar`). Por isso ele recusa continuar depois de uma migração nova, e o runbook pede um backup completo
// depois de qualquer escrita por script.
import { caminhoNaUrl, caminhoRelativo, colecaoDe } from './documentos.mjs';

/**
 * @typedef {{ name: string, fields?: Record<string, any>, createTime?: string, updateTime?: string }} DocumentoRest
 * @typedef {(metodo: string, url: string, corpo?: unknown) => Promise<{ status: number, json: any }>} Ler
 * @typedef {{ colecoes: readonly string[], documentos: (caminhoDaColecao: string) => DocumentoRest[] }} ArvoreDoBackup
 * @typedef {ReturnType<typeof criarLeituraDaArvore>} LeituraDaArvore
 */

/** Margem do corte: cobre a diferença entre o relógio desta máquina e o do servidor, que grava o carimbo. */
export const MARGEM_DO_CORTE_MS = 10 * 60_000;
const MIGRACOES = 'Migracoes';
const PAGINA = 300;
const EM_PARALELO = 8;
const SEM_BACKUP = { colecoes: [], documentos: () => [] };

/** Executa `tarefa` para cada item, com no máximo `EM_PARALELO` ao mesmo tempo. */
async function emParalelo(/** @type {readonly any[]} */ itens, /** @type {(item: any) => Promise<void>} */ tarefa) {
  let proximo = 0;
  const trabalhar = async () => {
    while (proximo < itens.length) await tarefa(itens[proximo++]);
  };
  await Promise.all(Array.from({ length: Math.min(EM_PARALELO, itens.length) }, trabalhar));
}

/**
 * As leituras da árvore pela API REST. Uma leitura que falha entra em `falhas`, e o backup sai marcado como incompleto.
 * `leituras()` é a estimativa do que o Firestore cobra: 1 por documento lido e, no mínimo, 1 por chamada.
 * @param {{ ler: Ler, raiz: string, falhas: string[] }} p
 */
export function criarLeituraDaArvore({ ler, raiz, falhas }) {
  let leituras = 0;
  async function chamar(
    /** @type {string} */ nome,
    /** @type {string} */ metodo,
    /** @type {string} */ url,
    /** @type {unknown} */ corpo = undefined,
  ) {
    const r = await ler(metodo, url, corpo);
    if (r.status !== 200) falhas.push(`${nome}: HTTP ${r.status} ${r.json?.error?.message ?? ''}`.trim());
    return r;
  }
  const doPai = (/** @type {string} */ pai) => `${raiz}/documents${pai ? `/${caminhoNaUrl(pai)}` : ''}`;

  const partes = (/** @type {string} */ colecao) => {
    const corte = colecao.lastIndexOf('/');
    return { pai: colecao.slice(0, Math.max(0, corte)), id: colecao.slice(corte + 1) };
  };

  return {
    leituras: () => leituras,
    /** Um documento, ou `null` se ele não existe. */
    async documento(/** @type {string} */ caminho) {
      leituras += 1;
      const r = await ler('GET', `${raiz}/documents/${caminhoNaUrl(caminho)}`);
      if (r.status === 200) return /** @type {DocumentoRest} */ (r.json);
      if (r.status !== 404) falhas.push(`documento ${caminho}: HTTP ${r.status}`);
      return null;
    },
    /** A coleção inteira. Com `showMissing`, vêm também os documentos ausentes que têm subcoleções (sem `createTime`). */
    async listar(/** @type {string} */ colecao) {
      /** @type {DocumentoRest[]} */
      const documentos = [];
      let pagina = '';
      do {
        const sufixo = pagina ? `&pageToken=${encodeURIComponent(pagina)}` : '';
        const r = await chamar(
          `coleção ${colecao}`,
          'GET',
          `${raiz}/documents/${caminhoNaUrl(colecao)}?pageSize=${PAGINA}&showMissing=true${sufixo}`,
        );
        if (r.status !== 200) break;
        const lidos = r.json?.documents ?? [];
        leituras += Math.max(1, lidos.length);
        documentos.push(...lidos);
        pagina = r.json?.nextPageToken ?? '';
      } while (pagina);
      return documentos;
    },
    /** As subcoleções de um documento, ou as coleções da raiz (caminho vazio). */
    async subcolecoes(/** @type {string} */ documento) {
      /** @type {string[]} */
      const ids = [];
      let pagina = '';
      do {
        const r = await chamar(
          `subcoleções de ${documento || 'raiz'}`,
          'POST',
          `${doPai(documento)}:listCollectionIds`,
          { pageSize: 100, ...(pagina ? { pageToken: pagina } : {}) },
        );
        leituras += 1;
        if (r.status !== 200) break;
        ids.push(...(r.json?.collectionIds ?? []));
        pagina = r.json?.nextPageToken ?? '';
      } while (pagina);
      return ids;
    },
    /** Os documentos com o carimbo a partir de `corte`; `null` se a leitura falhou. */
    async desde(/** @type {string} */ colecao, /** @type {string} */ campo, /** @type {string} */ corte) {
      const { pai, id } = partes(colecao);
      const consulta = {
        from: [{ collectionId: id }],
        where: {
          fieldFilter: { field: { fieldPath: campo }, op: 'GREATER_THAN_OR_EQUAL', value: { timestampValue: corte } },
        },
        orderBy: [{ field: { fieldPath: campo } }, { field: { fieldPath: '__name__' } }],
        limit: PAGINA,
      };
      /** @type {DocumentoRest[]} */
      const documentos = [];
      for (;;) {
        const ultimo = documentos.at(-1);
        const cursor = ultimo
          ? { startAt: { values: [ultimo.fields?.[campo], { referenceValue: ultimo.name }], before: false } }
          : {};
        const r = await chamar(`mudanças de ${colecao}`, 'POST', `${doPai(pai)}:runQuery`, {
          structuredQuery: { ...consulta, ...cursor },
        });
        if (r.status !== 200) return null;
        const lidos = /** @type {any[]} */ (r.json ?? []).flatMap((x) => (x.document ? [x.document] : []));
        leituras += Math.max(1, lidos.length);
        documentos.push(...lidos);
        if (lidos.length < PAGINA) return documentos;
      }
    },
    /** A contagem da coleção no servidor (1 leitura a cada 1.000 documentos); `null` se a leitura falhou. */
    async contar(/** @type {string} */ colecao) {
      const { pai, id } = partes(colecao);
      const r = await chamar(`contagem de ${colecao}`, 'POST', `${doPai(pai)}:runAggregationQuery`, {
        structuredAggregationQuery: {
          structuredQuery: { from: [{ collectionId: id }] },
          aggregations: [{ alias: 'n', count: {} }],
        },
      });
      if (r.status !== 200) return null;
      const n = Number(r.json?.[0]?.result?.aggregateFields?.n?.integerValue ?? 0);
      leituras += Math.max(1, Math.ceil(n / 1000));
      return n;
    },
  };
}

/** O campo de carimbo que todos os documentos da coleção têm, ou `null`: sem ele, a coleção é relida inteira. */
export function carimboDaColecao(/** @type {readonly DocumentoRest[]} */ documentos) {
  if (!documentos.length) return null;
  return (
    ['atualizadoEm', 'em'].find((campo) => documentos.every((d) => d.fields?.[campo]?.timestampValue !== undefined)) ??
    null
  );
}

/** `Empresas/{e}` e `Empresas/{e}/Lojas/{l}`: ganham coleções novas sem mudar o próprio documento. */
const ehEstrutural = (/** @type {string} */ documento) => /^Empresas\/[^/]+(\/Lojas\/[^/]+)?$/.test(documento);
const porNome = (/** @type {DocumentoRest} */ a, /** @type {DocumentoRest} */ b) => (a.name < b.name ? -1 : 1);

/**
 * Lê a árvore e devolve os documentos de cada coleção. Sem `anterior`, lê tudo; com ele, só o que mudou. Com `empresa`,
 * só ela, com o que ela usa de fora: as contas dos membros (`Usuarios`) e o plano.
 * @param {LeituraDaArvore} leitura
 * @param {{ anterior?: { arvore: ArvoreDoBackup, inicio: string } | null, empresa?: string | null }} [p]
 */
export async function lerArvoreDoBackup(leitura, { anterior = null, empresa = null } = {}) {
  /** @type {ArvoreDoBackup} */
  const base = anterior?.arvore ?? SEM_BACKUP;
  const corte = anterior ? new Date(Date.parse(anterior.inicio) - MARGEM_DO_CORTE_MS).toISOString() : '';
  const naBase = new Set(base.colecoes);
  /** @type {Map<string, string[]>} documento → subcoleções dele no backup anterior */
  const subsDaBase = new Map();
  for (const c of base.colecoes) {
    const pai = colecaoDe(c);
    if (pai) subsDaBase.set(pai, [...(subsDaBase.get(pai) ?? []), c]);
  }
  /** @type {Map<string, DocumentoRest[]>} */
  const colecoes = new Map();
  /** @type {string[]} */
  const relidas = [];
  let consultados = 0;
  let ausentes = 0;

  if (anterior) await recusarDepoisDeMigracao(leitura, base, corte);

  function copiarDaBase(/** @type {string} */ documento) {
    for (const sub of subsDaBase.get(documento) ?? []) {
      const documentos = base.documentos(sub);
      colecoes.set(sub, documentos);
      for (const d of documentos) copiarDaBase(caminhoRelativo(d.name));
    }
  }
  /** O backup anterior com o que mudou por cima, com a contagem conferida; `null` se é preciso reler a coleção. */
  async function mesclar(
    /** @type {string} */ colecao,
    /** @type {DocumentoRest[]} */ daBase,
    /** @type {string} */ campo,
  ) {
    // Uma gravação entre a consulta e a contagem também faz as duas divergirem: consulta mais uma vez antes de reler.
    for (let tentativa = 0; tentativa < 2; tentativa++) {
      const mudados = await leitura.desde(colecao, campo, corte);
      if (!mudados) return null;
      const juntos = new Map([...daBase, ...mudados].map((d) => [d.name, d]));
      if ((await leitura.contar(colecao)) === juntos.size) return [...juntos.values()];
    }
    return null;
  }
  async function atualizar(/** @type {string} */ colecao) {
    const daBase = naBase.has(colecao) ? base.documentos(colecao) : [];
    const campo = carimboDaColecao(daBase);
    const mesclados = campo ? await mesclar(colecao, daBase, campo) : null;
    if (!mesclados && daBase.length) relidas.push(colecao);
    const listados = mesclados ?? (await leitura.listar(colecao));
    const documentos = listados.filter((d) => d.createTime).sort(porNome);
    colecoes.set(colecao, documentos);
    // Um documento ausente que tem subcoleções não aparece na consulta por carimbo: vem do backup anterior.
    const nomes = new Set(listados.map((d) => caminhoRelativo(d.name)));
    const ausentesDaBase = mesclados
      ? [...subsDaBase.keys()].filter((doc) => colecaoDe(doc) === colecao && !nomes.has(doc))
      : [];
    ausentes += listados.length - documentos.length + ausentesDaBase.length;
    const antes = new Map(daBase.map((d) => [d.name, d.updateTime]));
    await emParalelo(
      [
        ...listados.map((d) => ({
          caminho: caminhoRelativo(d.name),
          mudou: !d.createTime || antes.get(d.name) !== d.updateTime,
        })),
        ...ausentesDaBase.map((caminho) => ({ caminho, mudou: true })),
      ],
      async ({ caminho, mudou }) => {
        if (mudou || ehEstrutural(caminho)) await descer(caminho);
        else copiarDaBase(caminho);
      },
    );
  }
  async function descer(/** @type {string} */ documento) {
    consultados += 1;
    for (const id of await leitura.subcolecoes(documento)) await atualizar(`${documento}/${id}`);
  }

  if (empresa) await lerSoAEmpresa(leitura, empresa, { colecoes, atualizar, descer });
  else for (const colecao of await leitura.subcolecoes('')) await atualizar(colecao);
  return { colecoes, relidas: relidas.sort(), consultados, ausentes };
}

/** A empresa com tudo abaixo dela, as contas dos membros e o plano (com as versões). */
async function lerSoAEmpresa(
  /** @type {LeituraDaArvore} */ leitura,
  /** @type {string} */ empresa,
  /** @type {{ colecoes: Map<string, DocumentoRest[]>, atualizar: (c: string) => Promise<void>, descer: (d: string) => Promise<void> }} */ p,
) {
  const caminho = `Empresas/${empresa}`;
  const documento = await leitura.documento(caminho);
  if (!documento) throw new Error(`A empresa ${empresa} não existe ou não pôde ser lida.`);
  p.colecoes.set('Empresas', [documento]);
  await p.descer(caminho);
  /** @type {DocumentoRest[]} */
  const usuarios = [];
  await emParalelo(p.colecoes.get(`${caminho}/Membros`) ?? [], async (membro) => {
    const usuario = await leitura.documento(`Usuarios/${caminhoRelativo(membro.name).split('/').pop()}`);
    if (usuario) usuarios.push(usuario);
  });
  p.colecoes.set('Usuarios', usuarios.sort(porNome));
  const planoId = documento.fields?.['assinatura']?.mapValue?.fields?.planoId?.stringValue;
  const plano = planoId ? await leitura.documento(`Planos/${planoId}`) : null;
  if (!plano) return;
  p.colecoes.set('Planos', [plano]);
  await p.descer(`Planos/${planoId}`);
}

/** Uma migração pode regravar documentos com o carimbo antigo, que o incremental não vê. */
async function recusarDepoisDeMigracao(
  /** @type {LeituraDaArvore} */ leitura,
  /** @type {ArvoreDoBackup} */ base,
  /** @type {string} */ corte,
) {
  const daBase = base.colecoes.includes(MIGRACOES) ? base.documentos(MIGRACOES) : [];
  const antes = new Map(daBase.map((d) => [d.name, d.updateTime]));
  const novas = ((await leitura.desde(MIGRACOES, 'atualizadoEm', corte)) ?? []).filter(
    (d) => antes.get(d.name) !== d.updateTime,
  );
  if (novas.length) {
    const ids = novas.map((d) => d.name.split('/').pop()).join(', ');
    throw new Error(`Uma migração rodou depois do backup anterior (${ids}). Faça um backup completo.`);
  }
}
