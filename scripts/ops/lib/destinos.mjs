// Destinos da restauração (F0-T03 e F0-T08): o emulador local, a homologação ou a produção.
//
// Os dois oferecem `ler(metodo, url, corpo)` e `gravar(escritas, permitidos, exigir?)`; `exigir` é a trava da escrita
// (padrão: a da restauração; o desfazer da migração usa `exigirEscritaDoDesfazer`). No emulador, toda
// chamada fica presa ao host local e ao projeto `demo-…` da instância. Na produção, a leitura passa
// pela lista fechada de `leitura.mjs` e a escrita pela de `escrita.mjs`.
import { configuracaoDoEmulador } from '../../emu/portas.mjs';
import { abrirSessaoDeEscrita, exigirEscritaDeRestauracao, raizDaApi } from './escrita.mjs';
import { PROJETO_HML } from './homologacao.mjs';
import { abrirSessaoDeLeitura, PROJETO_PRODUCAO } from './leitura.mjs';

const HOSTS_LOCAIS = new Set(['127.0.0.1', 'localhost', '::1']);

/** Emulador da instância indicada por CRODILOJA_EMU_INSTANCIA e CRODILOJA_EMU_PROJETO. */
export async function abrirDestinoNoEmulador(env = process.env) {
  const { projeto, emuladores } = configuracaoDoEmulador(env);
  const { host, port } = emuladores.firestore;
  if (!HOSTS_LOCAIS.has(host)) throw new Error(`O emulador precisa estar nesta máquina, e o host é ${host}.`);
  const origem = `http://${host}:${port}`;
  const raiz = raizDaApi(projeto, origem);
  try {
    await fetch(`${origem}/`, { signal: AbortSignal.timeout(3000) });
  } catch {
    throw new Error(
      `O emulador do Firestore não responde em ${host}:${port}. Rode "npm run emu" com as mesmas variáveis CRODILOJA_EMU_*.`,
    );
  }

  async function chamar(metodo, url, corpo) {
    if (!url.startsWith(`${raiz}/documents`))
      throw new Error(`Chamada recusada: ${url} fica fora do emulador ${projeto}.`);
    const resposta = await fetch(url, {
      method: metodo,
      // "owner" é a credencial de administrador do emulador: ignora as regras, como a conta do firebase-tools na nuvem.
      headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
      // O método vem de uma variável, e só o POST leva corpo: o aviso de "body num GET" não se aplica.
      // oxlint-disable-next-line unicorn/no-invalid-fetch-options
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
    let json = null;
    try {
      json = await resposta.json();
    } catch {
      json = null;
    }
    return { status: resposta.status, json };
  }

  return {
    tipo: 'emulador',
    projeto,
    raiz,
    descricao: `emulador ${projeto} em ${host}:${port}`,
    ler: chamar,
    async gravar(writes, permitidos, exigir = exigirEscritaDeRestauracao) {
      const url = `${raiz}/documents:commit`;
      const corpo = { writes };
      exigir({ metodo: 'POST', url, corpo, projeto, raiz, permitidos });
      return chamar('POST', url, corpo);
    },
  };
}

/** Projeto na nuvem (produção ou homologação): leitura com a lista fechada e escrita só pelo commit do plano. */
async function abrirDestinoNaNuvem(raizDoRepositorio, projeto, tipo, rotulo) {
  const leitura = await abrirSessaoDeLeitura(raizDoRepositorio, projeto);
  let escrita = null;
  return {
    tipo,
    projeto,
    raiz: raizDaApi(projeto),
    descricao: `${rotulo} ${projeto} (conta ${leitura.conta})`,
    ler: leitura.ler,
    async gravar(writes, permitidos, exigir) {
      escrita ??= await abrirSessaoDeEscrita(raizDoRepositorio, projeto);
      return escrita.gravar(writes, permitidos, exigir);
    },
  };
}

/** Produção. */
export function abrirDestinoNaProducao(raizDoRepositorio) {
  return abrirDestinoNaNuvem(raizDoRepositorio, PROJETO_PRODUCAO, 'producao', 'PRODUÇÃO');
}

/** Homologação (F0-T08): o mesmo caminho de escrita da produção, num projeto sem dados reais. */
export function abrirDestinoNaHomologacao(raizDoRepositorio) {
  return abrirDestinoNaNuvem(raizDoRepositorio, PROJETO_HML, 'hml', 'homologação');
}
