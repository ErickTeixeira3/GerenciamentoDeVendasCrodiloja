// Carga de documentos e contas no emulador (F0-T06). Usada pelo `npm run emu:seed` e pelos testes E2E.
//
// Só fala com o emulador local da instância (CRODILOJA_EMU_*), com a credencial de administrador do
// emulador ("owner"), que ignora as regras. A limpeza usa os endpoints do próprio emulador, que não
// existem na nuvem.
import { configuracaoDoEmulador } from '../../emu/portas.mjs';
import { caminhoNaUrl, referenciasNoProjeto } from '../../ops/lib/documentos.mjs';

/** Senha das contas no emulador. Só vale nesta máquina; a homologação usa outra, que não é gravada. */
export const SENHA_DO_EMULADOR = 'emulador-crodiloja';
const LOTE = 500;
const HOSTS_LOCAIS = new Set(['127.0.0.1', 'localhost', '::1']);

/** Endereços e chamadas do emulador da instância. */
export function emuladorDaInstancia(env = process.env) {
  const { projeto, emuladores } = configuracaoDoEmulador(env);
  for (const nome of /** @type {const} */ (['firestore', 'auth'])) {
    if (!HOSTS_LOCAIS.has(emuladores[nome].host))
      throw new Error(`O emulador ${nome} precisa estar nesta máquina, e o host é ${emuladores[nome].host}.`);
  }
  const firestore = `http://${emuladores.firestore.host}:${emuladores.firestore.port}`;
  const auth = `http://${emuladores.auth.host}:${emuladores.auth.port}`;
  const documentos = `${firestore}/v1/projects/${projeto}/databases/(default)/documents`;

  async function chamar(/** @type {string} */ metodo, /** @type {string} */ url, /** @type {unknown} */ corpo) {
    const resposta = await fetch(url, {
      method: metodo,
      headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
      // oxlint-disable-next-line unicorn/no-invalid-fetch-options -- só o POST leva corpo
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    });
    const texto = await resposta.text();
    if (!resposta.ok)
      throw new Error(`Emulador respondeu ${resposta.status} em ${metodo} ${url}: ${texto.slice(0, 300)}`);
    return texto ? JSON.parse(texto) : null;
  }

  return {
    projeto,
    chamar,
    documentos,
    /** Apaga todos os documentos e todas as contas do emulador. */
    async limpar() {
      await chamar('DELETE', `${firestore}/emulator/v1/projects/${projeto}/databases/(default)/documents`);
      await chamar('DELETE', `${auth}/emulator/v1/projects/${projeto}/accounts`);
    },
    /** Cria uma conta com o UID indicado. */
    async criarConta(
      /** @type {{ uid: string, email: string, desabilitada?: boolean, claims?: Record<string, unknown> }} */ conta,
      /** @type {string} */ senha,
    ) {
      const base = `${auth}/identitytoolkit.googleapis.com/v1/projects/${projeto}`;
      await chamar('POST', `${base}/accounts`, { localId: conta.uid, email: conta.email, password: senha });
      if (conta.desabilitada || conta.claims) {
        await chamar('POST', `${base}/accounts:update`, {
          localId: conta.uid,
          ...(conta.desabilitada ? { disableUser: true } : {}),
          ...(conta.claims ? { customAttributes: JSON.stringify(conta.claims) } : {}),
        });
      }
    },
    /** Grava documentos `{ caminho, fields }` em lotes atômicos. */
    async gravar(/** @type {{ caminho: string, fields: Record<string, unknown> }[]} */ docs) {
      for (let i = 0; i < docs.length; i += LOTE) {
        const writes = docs.slice(i, i + LOTE).map((d) => ({
          update: {
            name: `projects/${projeto}/databases/(default)/documents/${d.caminho}`,
            fields: referenciasNoProjeto(d.fields, projeto),
          },
        }));
        await chamar('POST', `${documentos}:commit`, { writes });
      }
    },
    /** Quantos documentos uma coleção tem, na raiz ou abaixo de um documento (`Empresas/x/Produtos`). */
    async contar(/** @type {string} */ colecao) {
      const corte = colecao.lastIndexOf('/');
      const pai = corte < 0 ? '' : `/${caminhoNaUrl(colecao.slice(0, corte))}`;
      const resposta = await chamar('POST', `${documentos}${pai}:runAggregationQuery`, {
        structuredAggregationQuery: {
          structuredQuery: { from: [{ collectionId: colecao.slice(corte + 1) }] },
          aggregations: [{ alias: 'n', count: {} }],
        },
      });
      return Number(resposta?.[0]?.result?.aggregateFields?.n?.integerValue ?? 0);
    },
  };
}

/**
 * Apaga o emulador e carrega as contas e os documentos indicados.
 * @param {{ contas: { uid: string, email: string, desabilitada?: boolean }[], documentos: { caminho: string, fields: Record<string, unknown> }[] }} dados
 */
export async function carregarNoEmulador(dados, { env = process.env, senha = SENHA_DO_EMULADOR } = {}) {
  const emulador = emuladorDaInstancia(env);
  await emulador.limpar();
  for (const conta of dados.contas) await emulador.criarConta(conta, senha);
  await emulador.gravar(dados.documentos);
  return emulador;
}
