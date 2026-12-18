// De onde as migrações leem a raiz (F6-T04; plano §6.2): de uma semente (`seed:gerar`), de um backup local
// (`backup:prod`) ou do próprio ambiente de destino (o normal na janela, §6.4). O instante de referência é sempre um
// dado da origem (o fim do backup, a data da semente, a última escrita lida), para a mesma origem gerar sempre os
// mesmos documentos: rodar de novo regrava o mesmo conteúdo (idempotência).
import { abrirSemente } from '../../seed/lib/arquivos.mjs';
import { abrirBackup } from '../../ops/lib/backup-local.mjs';
import { caminhoNaUrl, caminhoRelativo, colecaoDe } from '../../ops/lib/documentos.mjs';
import { REGISTRO_DE_COLECOES } from '../../modelo/caminhosV2';
import { caminhosDaEmpresa } from '../../modelo/caminhosV2';
import type { ContaDaRaiz, DadosDaRaiz, DocDaRaiz } from './contexto';
import { decodificarCampos, instante, type CamposRest, type Instante } from './valores';
import type { UsuarioDoAuth } from './auth';

const agrupar = (docs: readonly { caminho: string; fields?: CamposRest }[]): Map<string, DocDaRaiz[]> => {
  const colecoes = new Map<string, DocDaRaiz[]>();
  for (const d of docs) {
    const colecao = colecaoDe(d.caminho);
    const lista = colecoes.get(colecao) ?? [];
    lista.push({ id: d.caminho.slice(colecao.length + 1), dados: decodificarCampos(d.fields) });
    colecoes.set(colecao, lista);
  }
  return colecoes;
};

const claimsDe = (texto: unknown): Record<string, unknown> => {
  if (typeof texto !== 'string' || !texto) return {};
  try {
    const o = JSON.parse(texto);
    return o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  } catch {
    return {};
  }
};

/** Semente anonimizada (R-0019): os mesmos ids da produção, e-mails `usuarioN@teste.local`. */
export function raizDaSemente(pasta: string): DadosDaRaiz {
  const { manifesto, documentos, contas } = abrirSemente(pasta);
  const fim = manifesto.origem?.fim ?? manifesto.geradaEm;
  return {
    colecoes: agrupar(documentos as { caminho: string; fields?: CamposRest }[]),
    contas: contas.map((c: { uid: string; email: string; desabilitada: boolean }) => ({
      uid: c.uid,
      email: c.email,
      nome: null,
      desabilitada: c.desabilitada,
      claims: {},
    })),
    lidaEm: instante(String(fim)),
    descricao: `semente ${pasta} (manifesto ${String(manifesto.sha256?.['firestore.json'] ?? '').slice(0, 12)})`,
  };
}

/** Backup local da produção (`backup:prod`), conferido pelo manifesto. */
export function raizDoBackup(pasta: string): DadosDaRaiz {
  const backup = abrirBackup(pasta);
  const docs: { caminho: string; fields?: CamposRest }[] = [];
  for (const colecao of (backup.colecoes as string[]).filter((c) => !c.includes('/'))) {
    for (const d of backup.documentos(colecao) as { name: string; fields?: CamposRest }[])
      docs.push({ caminho: caminhoRelativo(d.name), ...(d.fields ? { fields: d.fields } : {}) });
  }
  const usuarios = backup.lerJson('auth/users.json') as {
    uid: string;
    email?: string;
    disabled?: boolean;
    customClaims?: string | null;
  }[];
  return {
    colecoes: agrupar(docs),
    contas: usuarios.map((u) => ({
      uid: u.uid,
      email: u.email ?? null,
      nome: null,
      desabilitada: Boolean(u.disabled),
      claims: claimsDe(u.customClaims),
    })),
    lidaEm: instante(String(backup.resumo.fim)),
    descricao: `backup ${backup.pasta} (manifesto ${backup.sha256.slice(0, 12)})`,
  };
}

/** As coleções da raiz (v1) que as migrações leem: as das declarações no layout `raiz`. */
export function colecoesDaRaiz(empresaId: string, lojaId: string): string[] {
  const { raiz } = caminhosDaEmpresa(empresaId, lojaId);
  const nomes = new Set<string>();
  for (const [chave, d] of REGISTRO_DE_COLECOES.entradas()) {
    if (d.reservada || (d.escopo === 'global' && d.nome !== 'Sistema')) continue;
    nomes.add((d.documento ? raiz.documento(chave) : raiz.colecao(chave)).split('/')[0] as string);
  }
  return [...nomes].sort();
}

export type Ler = (metodo: string, url: string, corpo?: unknown) => Promise<{ status: number; json: any }>;

/**
 * A raiz do próprio ambiente: as coleções v1 (só leitura) e as contas do Auth. `lerContas` devolve a lista do
 * `accounts:query` (no emulador, pelo endereço dele; na nuvem, pela lista fechada de leitura).
 */
const COLECAO_DO_SISTEMA = REGISTRO_DE_COLECOES.exigir('global/Sistema').nome;

export async function raizDoAmbiente(
  ler: Ler,
  raizDaApi: string,
  colecoes: readonly string[],
  lerContas: () => Promise<readonly UsuarioDoAuth[]>,
  descricao: string,
): Promise<DadosDaRaiz> {
  const docs: { caminho: string; fields?: CamposRest }[] = [];
  let ultima: Instante | null = null;
  for (const colecao of colecoes) {
    let pagina = '';
    do {
      const sufixo = `?pageSize=300${pagina ? `&pageToken=${encodeURIComponent(pagina)}` : ''}`;
      const r = await ler('GET', `${raizDaApi}/documents/${caminhoNaUrl(colecao)}${sufixo}`);
      if (r.status !== 200) throw new Error(`A leitura da coleção ${colecao} falhou: HTTP ${r.status}.`);
      for (const d of (r.json?.documents ?? []) as { name: string; fields?: CamposRest; updateTime: string }[]) {
        docs.push({ caminho: caminhoRelativo(d.name), ...(d.fields ? { fields: d.fields } : {}) });
        // `Sistema/app` é o mesmo documento na raiz e na v2 (a M001 o regrava): não entra no instante de leitura,
        // senão rodar de novo mudaria o `lidaEm` e regravaria tudo.
        const em = instante(d.updateTime);
        if (colecao !== COLECAO_DO_SISTEMA && (!ultima || em.ms() > ultima.ms())) ultima = em;
      }
      pagina = r.json?.nextPageToken ?? '';
    } while (pagina);
  }
  const contas: ContaDaRaiz[] = (await lerContas()).map((u) => ({
    uid: u.localId,
    email: u.email ?? null,
    nome: u.displayName ?? null,
    desabilitada: Boolean(u.disabled),
    claims: claimsDe(u.customAttributes),
  }));
  return { colecoes: agrupar(docs), contas, lidaEm: ultima ?? instante('2000-01-01T00:00:00Z'), descricao };
}
