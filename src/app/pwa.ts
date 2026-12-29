// Registro do Service Worker e aviso de atualização do PWA (F9-T04; D-19, E-22).

export type OuvintePwa = (atualizacaoDisponivel: boolean) => void;

export interface TrabalhadorInstalando {
  readonly state: string;
  addEventListener(evento: 'statechange', ouvinte: () => void): void;
}

export interface TrabalhadorEmEspera {
  postMessage(mensagem: { readonly type: 'SKIP_WAITING' }): void;
}

export interface RegistroServiceWorker {
  readonly waiting: TrabalhadorEmEspera | null;
  readonly installing: TrabalhadorInstalando | null;
  addEventListener(evento: 'updatefound', ouvinte: () => void): void;
}

export interface ContainerServiceWorker {
  readonly controller: unknown;
  register(url: string, opcoes?: { readonly scope?: string }): Promise<RegistroServiceWorker>;
  addEventListener(evento: 'controllerchange', ouvinte: () => void): void;
}

export interface AmbientePwa {
  readonly producao: boolean;
  readonly emulador: boolean;
  readonly serviceWorker?: ContainerServiceWorker | undefined;
  readonly recarregar?: (() => void) | undefined;
}

const ambienteDoNavegador = (): AmbientePwa => ({
  producao: import.meta.env.PROD,
  emulador: import.meta.env.VITE_USAR_EMULADOR === 'true',
  serviceWorker:
    typeof navigator !== 'undefined' && 'serviceWorker' in navigator
      ? (navigator.serviceWorker as unknown as ContainerServiceWorker)
      : undefined,
  recarregar: typeof window !== 'undefined' ? () => window.location.reload() : undefined,
});

let disponivel = false;
let registroAtivo: RegistroServiceWorker | null = null;
let ambienteAtivo: AmbientePwa | null = null;
const ouvintes = new Set<OuvintePwa>();

function definirDisponivel(proximo: boolean): void {
  if (disponivel === proximo) return;
  disponivel = proximo;
  for (const ouvinte of ouvintes) ouvinte(disponivel);
}

export function atualizacaoDisponivel(): boolean {
  return disponivel;
}

export function observarAtualizacaoPwa(ouvinte: OuvintePwa): () => void {
  ouvintes.add(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
  };
}

export function deveRegistrarPwa(ambiente: Pick<AmbientePwa, 'producao' | 'emulador' | 'serviceWorker'>): boolean {
  return ambiente.producao && !ambiente.emulador && Boolean(ambiente.serviceWorker);
}

export async function iniciarPwa(ambiente: AmbientePwa = ambienteDoNavegador()): Promise<boolean> {
  if (!deveRegistrarPwa(ambiente) || !ambiente.serviceWorker) return false;
  ambienteAtivo = ambiente;
  const sw = ambiente.serviceWorker;

  try {
    const registro = await sw.register('/sw.js', { scope: '/' });
    registroAtivo = registro;

    if (registro.waiting && sw.controller) {
      definirDisponivel(true);
    }

    registro.addEventListener('updatefound', () => {
      const instalando = registro.installing;
      if (!instalando) return;
      instalando.addEventListener('statechange', () => {
        if (instalando.state === 'installed' && sw.controller) {
          definirDisponivel(true);
        }
      });
    });
    return true;
  } catch (erro) {
    // Sem o service worker, o app funciona, sem a instalação nem a carga sem rede (F14-T05: a falha fica no console).
    console.warn('PWA: o service worker não foi registrado.', erro);
    return false;
  }
}

export async function aplicarAtualizacao(): Promise<void> {
  const esperando = registroAtivo?.waiting;
  const sw = ambienteAtivo?.serviceWorker;
  if (!esperando || !sw) return;

  let recarregou = false;
  sw.addEventListener('controllerchange', () => {
    if (recarregou) return;
    recarregou = true;
    ambienteAtivo?.recarregar?.();
  });

  esperando.postMessage({ type: 'SKIP_WAITING' });
  definirDisponivel(false);
}

export function redefinirPwaParaTeste(): void {
  disponivel = false;
  registroAtivo = null;
  ambienteAtivo = null;
  ouvintes.clear();
}
