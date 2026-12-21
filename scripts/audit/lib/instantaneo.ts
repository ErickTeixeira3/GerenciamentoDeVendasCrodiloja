// Instantâneo dos documentos (F6-T04; D-78): todos os documentos de um ambiente ou de um backup local, pelo caminho,
// já lidos do formato REST. É o que o `audit:schema`, o `audit:invariantes`, o recálculo dos contadores e a
// verificação das migrações percorrem. A leitura do ambiente só usa `ler` (GET de documentos e `listCollectionIds`),
// que na nuvem passa pela lista fechada de `scripts/ops/lib/leitura.mjs`.
import { abrirBackup } from '../../ops/lib/backup-local.mjs';
import { caminhoNaUrl, caminhoRelativo } from '../../ops/lib/documentos.mjs';
import { decodificarCampos, type CamposRest, type Documento } from '../../migrations/lib/valores';

export type Instantaneo = ReadonlyMap<string, Documento>;

export interface DocDoInstantaneo {
  readonly id: string;
  readonly caminho: string;
  readonly dados: Documento;
}

/** Os documentos que são filhos diretos de uma coleção (`Empresas/e/Produtos` → os produtos). */
export function filhos(instantaneo: Instantaneo, colecao: string): DocDoInstantaneo[] {
  const prefixo = `${colecao}/`;
  const saida: DocDoInstantaneo[] = [];
  for (const [caminho, dados] of instantaneo) {
    if (!caminho.startsWith(prefixo)) continue;
    const id = caminho.slice(prefixo.length);
    if (!id.includes('/')) saida.push({ id, caminho, dados });
  }
  return saida.sort((a, b) => a.caminho.localeCompare(b.caminho));
}

interface DocumentoRest {
  readonly name: string;
  readonly fields?: CamposRest;
  readonly updateTime?: string;
}

/**
 * Instantâneo de um backup local (`backup:prod`), com as subcoleções em qualquer nível (R-0017), e o `updateTime` de
 * cada documento no backup (as pré-condições do recálculo na produção, F11-T06.b).
 */
export function instantaneoDoBackup(pasta: string): {
  instantaneo: Instantaneo;
  atualizacoes: ReadonlyMap<string, string>;
  descricao: string;
} {
  const backup = abrirBackup(pasta);
  if (!backup.consultouSubcolecoes) throw new Error('O backup não consultou subcoleções: não tem os dados v2.');
  const docs = new Map<string, Documento>();
  const atualizacoes = new Map<string, string>();
  for (const colecao of backup.colecoes) {
    for (const d of backup.documentos(colecao) as DocumentoRest[]) {
      const caminho = caminhoRelativo(d.name);
      docs.set(caminho, decodificarCampos(d.fields));
      if (d.updateTime) atualizacoes.set(caminho, d.updateTime);
    }
  }
  return {
    instantaneo: docs,
    atualizacoes,
    descricao: `${backup.pasta} (manifesto ${backup.sha256.slice(0, 12)})`,
  };
}

export type Ler = (metodo: string, url: string, corpo?: unknown) => Promise<{ status: number; json: any }>;

/**
 * Lê do ambiente todos os documentos abaixo de cada caminho (`Empresas/crodiloja`, `Sistema`…), em qualquer nível,
 * guardando também o `updateTime` de cada um (para as pré-condições das escritas).
 */
export async function lerArvore(
  ler: Ler,
  raizDaApi: string,
  inicio: { readonly documentos?: readonly string[]; readonly colecoes?: readonly string[] },
): Promise<{ docs: Map<string, Documento>; atualizacoes: Map<string, string>; rest: Map<string, CamposRest> }> {
  const docs = new Map<string, Documento>();
  const atualizacoes = new Map<string, string>();
  const rest = new Map<string, CamposRest>();
  const exigir = (r: { status: number }, oQue: string) => {
    if (r.status !== 200) throw new Error(`A leitura de ${oQue} falhou: HTTP ${r.status}.`);
  };
  async function subcolecoes(caminhoDoDocumento: string): Promise<string[]> {
    const ids: string[] = [];
    let pagina = '';
    do {
      const r = await ler('POST', `${raizDaApi}/documents/${caminhoNaUrl(caminhoDoDocumento)}:listCollectionIds`, {
        pageSize: 100,
        ...(pagina ? { pageToken: pagina } : {}),
      });
      exigir(r, `subcoleções de ${caminhoDoDocumento}`);
      ids.push(...((r.json?.collectionIds as string[] | undefined) ?? []));
      pagina = r.json?.nextPageToken ?? '';
    } while (pagina);
    return ids;
  }
  async function colecao(caminho: string): Promise<void> {
    let pagina = '';
    const achados: string[] = [];
    do {
      const sufixo = `?pageSize=300&showMissing=true${pagina ? `&pageToken=${encodeURIComponent(pagina)}` : ''}`;
      const r = await ler('GET', `${raizDaApi}/documents/${caminhoNaUrl(caminho)}${sufixo}`);
      exigir(r, caminho);
      for (const d of (r.json?.documents as DocumentoRest[] | undefined) ?? []) {
        const c = caminhoRelativo(d.name);
        achados.push(c);
        if (d.updateTime) {
          docs.set(c, decodificarCampos(d.fields));
          rest.set(c, d.fields ?? {});
          atualizacoes.set(c, d.updateTime);
        }
      }
      pagina = r.json?.nextPageToken ?? '';
    } while (pagina);
    for (const c of achados) await documento(c);
  }
  async function documento(caminho: string): Promise<void> {
    for (const sub of await subcolecoes(caminho)) await colecao(`${caminho}/${sub}`);
  }
  for (const c of inicio.colecoes ?? []) await colecao(c);
  for (const d of inicio.documentos ?? []) {
    const r = await ler('GET', `${raizDaApi}/documents/${caminhoNaUrl(d)}`);
    if (r.status === 200) {
      docs.set(d, decodificarCampos(r.json?.fields));
      rest.set(d, r.json?.fields ?? {});
      atualizacoes.set(d, r.json?.updateTime);
    } else if (r.status !== 404) {
      exigir(r, d);
    }
    await documento(d);
  }
  return { docs, atualizacoes, rest };
}
