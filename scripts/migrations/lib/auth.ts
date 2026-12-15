// Contas do Auth para as migrações (F6-T04): a leitura (para achar o UID de quem gravou e as claims de hoje) e, só no
// emulador, a gravação da claim `plataformaAdmin` da M002. Na homologação e na produção, a claim não é gravada por
// aqui: o executor a mostra como passo da virada (F6-T07), porque as travas de escrita só cobrem o Firestore.
import { configuracaoDoEmulador } from '../../emu/portas.mjs';
import type { ClaimAGravar } from './comuns';
import type { Ler } from './origem';

const HOSTS_LOCAIS = new Set(['127.0.0.1', 'localhost', '::1']);

export interface UsuarioDoAuth {
  readonly localId: string;
  readonly email?: string;
  readonly displayName?: string;
  readonly disabled?: boolean;
  readonly customAttributes?: string;
}

function origemDoAuthNoEmulador(env: NodeJS.ProcessEnv): { origem: string; projeto: string } {
  const { projeto, emuladores } = configuracaoDoEmulador(env);
  const { host, port } = emuladores.auth as { host: string; port: number };
  if (!HOSTS_LOCAIS.has(host)) throw new Error(`O emulador do Auth precisa estar nesta máquina, e o host é ${host}.`);
  return { origem: `http://${host}:${port}/identitytoolkit.googleapis.com/v1/projects/${projeto}`, projeto };
}

async function consultar(chamar: (corpo: unknown) => Promise<{ status: number; json: any }>): Promise<UsuarioDoAuth[]> {
  const usuarios: UsuarioDoAuth[] = [];
  for (let offset = 0; ; offset += 500) {
    const r = await chamar({ returnUserInfo: true, limit: '500', offset: String(offset) });
    if (r.status !== 200) throw new Error(`A leitura das contas falhou: HTTP ${r.status}.`);
    const lote = (r.json?.userInfo as UsuarioDoAuth[] | undefined) ?? [];
    usuarios.push(...lote);
    if (lote.length < 500) return usuarios;
  }
}

const postarNoEmulador = async (url: string, corpo: unknown) => {
  const resposta = await fetch(url, {
    method: 'POST',
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: JSON.stringify(corpo),
  });
  let json: unknown = null;
  try {
    json = await resposta.json();
  } catch {
    json = null;
  }
  return { status: resposta.status, json: json as any };
};

/**
 * O emulador do Auth não implementa `limit` nem `offset` no `accounts:query` (responde 501) e devolve todas as contas
 * de uma vez: uma chamada só, sem paginação.
 */
export async function lerContasDoEmulador(env: NodeJS.ProcessEnv = process.env): Promise<UsuarioDoAuth[]> {
  const { origem } = origemDoAuthNoEmulador(env);
  const r = await postarNoEmulador(`${origem}/accounts:query`, { returnUserInfo: true });
  if (r.status !== 200) throw new Error(`A leitura das contas falhou: HTTP ${r.status}.`);
  return (r.json?.userInfo as UsuarioDoAuth[] | undefined) ?? [];
}

/** Na nuvem, pela lista fechada de leitura (`accounts:query` está nela). */
export function lerContasDaNuvem(ler: Ler, projeto: string): Promise<UsuarioDoAuth[]> {
  return consultar((corpo) =>
    ler('POST', `https://identitytoolkit.googleapis.com/v1/projects/${projeto}/accounts:query`, corpo),
  );
}

/** Grava as claims no emulador do Auth (M002). Devolve quantas contas mudaram. */
export async function gravarClaimsNoEmulador(
  claims: readonly ClaimAGravar[],
  atuais: ReadonlyMap<string, Readonly<Record<string, unknown>>>,
  env: NodeJS.ProcessEnv = process.env,
): Promise<number> {
  const { origem } = origemDoAuthNoEmulador(env);
  let gravadas = 0;
  for (const c of claims) {
    if (JSON.stringify(atuais.get(c.uid) ?? {}) === JSON.stringify(c.claims)) continue;
    const r = await postarNoEmulador(`${origem}/accounts:update`, {
      localId: c.uid,
      customAttributes: JSON.stringify(c.claims),
    });
    if (r.status !== 200) throw new Error(`A claim da conta ${c.uid.slice(0, 4)}… não foi gravada: HTTP ${r.status}.`);
    gravadas++;
  }
  return gravadas;
}
