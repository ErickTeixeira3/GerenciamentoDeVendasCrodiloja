// Regras do ambiente do app (F0-T04). Funções puras, sem `import.meta.env`, para poderem ser testadas.
// Quem aplica as regras à configuração real é `ambienteAtual.js`.

export const PROJETO_PRODUCAO = 'crodiloja-599eb';

const OBRIGATORIAS = [
  ['apiKey', 'VITE_FIREBASE_API_KEY'],
  ['authDomain', 'VITE_FIREBASE_AUTH_DOMAIN'],
  ['projectId', 'VITE_FIREBASE_PROJECT_ID'],
  ['storageBucket', 'VITE_FIREBASE_STORAGE_BUCKET'],
  ['messagingSenderId', 'VITE_FIREBASE_MESSAGING_SENDER_ID'],
  ['appId', 'VITE_FIREBASE_APP_ID'],
];

/**
 * @typedef {{ apiKey: string, authDomain: string, projectId: string, storageBucket: string,
 *   messagingSenderId: string, appId: string, measurementId?: string }} ConfiguracaoFirebase
 * @typedef {{ host: string, portaFirestore: number, portaAuth: number }} Emulador
 * @typedef {{ modo: string, usarEmulador: boolean, emulador: Emulador, firebase: ConfiguracaoFirebase }} Ambiente
 */

/**
 * Monta a configuração a partir das variáveis do Vite (`.env.<modo>`).
 * Lança erro com o nome da variável que falta.
 * @param {Record<string, string | boolean | undefined>} env
 * @returns {Ambiente}
 */
export function lerAmbiente(env) {
  const firebase = {};
  for (const [chave, variavel] of OBRIGATORIAS) {
    if (!env[variavel]) {
      throw new Error(`Configuração ausente: ${variavel} no modo "${env.MODE}". Confira o arquivo .env.${env.MODE}.`);
    }
    firebase[chave] = env[variavel];
  }
  if (env.VITE_FIREBASE_MEASUREMENT_ID) firebase.measurementId = env.VITE_FIREBASE_MEASUREMENT_ID;
  return {
    modo: env.MODE,
    usarEmulador: env.VITE_USAR_EMULADOR === 'true',
    emulador: {
      host: env.VITE_EMULADOR_HOST || '127.0.0.1',
      portaFirestore: Number(env.VITE_EMULADOR_PORTA_FIRESTORE || 8180),
      portaAuth: Number(env.VITE_EMULADOR_PORTA_AUTH || 9099),
    },
    firebase,
  };
}

/**
 * Endereço da própria máquina ou da rede local (onde a versão de produção nunca deve rodar).
 * @param {string} hostname
 * @returns {boolean}
 */
export function enderecoLocal(hostname) {
  return (
    ['localhost', '127.0.0.1', '0.0.0.0', '::1', '[::1]'].includes(hostname) ||
    hostname.startsWith('10.') ||
    hostname.startsWith('192.168.') ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(hostname) ||
    hostname.endsWith('.local')
  );
}

/**
 * Devolve o motivo pelo qual o app não pode rodar com esta configuração, ou `null`.
 * - o servidor de desenvolvimento nunca usa a produção;
 * - a configuração de produção só roda fora da máquina e da rede local (o domínio publicado);
 * - o emulador só aceita projetos `demo-…`, que não existem na nuvem.
 * @param {{ ambiente: Ambiente, desenvolvimento: boolean, hostname: string }} p
 * @returns {string | null}
 */
export function motivoParaBloquear({ ambiente, desenvolvimento, hostname }) {
  const producao = ambiente.firebase.projectId === PROJETO_PRODUCAO;
  if (producao && desenvolvimento) {
    return 'O servidor local (dev ou preview) não pode usar o projeto de produção. Use "npm run dev", que aponta para o emulador.';
  }
  if (producao && !ambiente.usarEmulador && enderecoLocal(hostname)) {
    return `A configuração de produção não roda em ${hostname}. Para testar nesta máquina, use "npm run dev" com o emulador.`;
  }
  if (ambiente.usarEmulador && !ambiente.firebase.projectId.startsWith('demo-')) {
    return `O emulador só aceita projetos "demo-…", e o configurado é "${ambiente.firebase.projectId}".`;
  }
  return null;
}

/**
 * Confere se o emulador do Firestore e o do Auth respondem. Rejeita com uma mensagem clara.
 * @param {Emulador} emulador
 * @param {typeof fetch} [buscar]
 * @returns {Promise<void>}
 */
export async function verificarEmulador(emulador, buscar = fetch) {
  const alvos = [
    ['Firestore', emulador.portaFirestore],
    ['Auth', emulador.portaAuth],
  ];
  for (const [nome, porta] of alvos) {
    try {
      await buscar(`http://${emulador.host}:${porta}/`, { mode: 'no-cors', signal: AbortSignal.timeout(3000) });
    } catch {
      throw new Error(
        `O emulador do ${nome} não responde em ${emulador.host}:${porta}. Rode "npm run emu" em outro terminal e recarregue a página.`,
      );
    }
  }
}
