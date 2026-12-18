// Regras do ambiente do app (F0-T04; convertido para TS strict na F10-T02). Funções puras, sem `import.meta.env`,
// para poderem ser testadas. Quem aplica as regras à configuração real é `ambienteAtual.ts`.

export const PROJETO_PRODUCAO = 'crodiloja-599eb';

type ChaveObrigatoriaFirebase = 'apiKey' | 'authDomain' | 'projectId' | 'storageBucket' | 'messagingSenderId' | 'appId';

const OBRIGATORIAS: readonly (readonly [ChaveObrigatoriaFirebase, string])[] = [
  ['apiKey', 'VITE_FIREBASE_API_KEY'],
  ['authDomain', 'VITE_FIREBASE_AUTH_DOMAIN'],
  ['projectId', 'VITE_FIREBASE_PROJECT_ID'],
  ['storageBucket', 'VITE_FIREBASE_STORAGE_BUCKET'],
  ['messagingSenderId', 'VITE_FIREBASE_MESSAGING_SENDER_ID'],
  ['appId', 'VITE_FIREBASE_APP_ID'],
];

export interface ConfiguracaoFirebase {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
}

export interface Emulador {
  readonly host: string;
  readonly portaFirestore: number;
  readonly portaAuth: number;
}

export interface Ambiente {
  readonly modo: string;
  readonly usarEmulador: boolean;
  readonly emulador: Emulador;
  readonly firebase: ConfiguracaoFirebase;
}

export type VariaveisDeAmbiente = Readonly<Record<string, string | boolean | undefined>>;

/**
 * Monta a configuração a partir das variáveis do Vite (`.env.<modo>`).
 * Lança erro com o nome da variável que falta.
 */
export function lerAmbiente(env: VariaveisDeAmbiente): Ambiente {
  const modo = String(env['MODE'] ?? '');
  const firebase = {} as ConfiguracaoFirebase;
  for (const [chave, variavel] of OBRIGATORIAS) {
    const valor = env[variavel];
    if (!valor || typeof valor !== 'string') {
      throw new Error(`Configuração ausente: ${variavel} no modo "${modo}". Confira o arquivo .env.${modo}.`);
    }
    firebase[chave] = valor;
  }
  const measurementId = env['VITE_FIREBASE_MEASUREMENT_ID'];
  if (typeof measurementId === 'string' && measurementId) firebase.measurementId = measurementId;
  return {
    modo,
    usarEmulador: env['VITE_USAR_EMULADOR'] === 'true',
    emulador: {
      host: String(env['VITE_EMULADOR_HOST'] || '127.0.0.1'),
      portaFirestore: Number(env['VITE_EMULADOR_PORTA_FIRESTORE'] || 8180),
      portaAuth: Number(env['VITE_EMULADOR_PORTA_AUTH'] || 9099),
    },
    firebase,
  };
}

/**
 * Endereço da própria máquina ou da rede local (onde a versão de produção nunca deve rodar).
 */
export function enderecoLocal(hostname: string): boolean {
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
 */
export function motivoParaBloquear({
  ambiente,
  desenvolvimento,
  hostname,
}: {
  readonly ambiente: Ambiente;
  readonly desenvolvimento: boolean;
  readonly hostname: string;
}): string | null {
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
 */
export async function verificarEmulador(emulador: Emulador, buscar: typeof fetch = fetch): Promise<void> {
  const alvos: readonly (readonly [string, number])[] = [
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
