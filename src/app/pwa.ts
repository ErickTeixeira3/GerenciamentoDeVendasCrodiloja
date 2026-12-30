// Registro do Service Worker e aviso de atualização do PWA (F9-T04; D-19, E-22).
// Desde a F15-T05.d (AF-64), `aplicarAtualizacao` serve também à versão mínima (`VersionGate`): sem uma versão já em
// espera, procura a do servidor, espera instalar e só então a ativa. Recarregar a página, sozinho, traz de novo a versão
// guardada no aparelho.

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
  /** Procura uma versão nova no servidor; sem rede, falha. */
  update(): Promise<unknown>;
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
  // No emulador, só o build do E2E do app instalado registra o service worker (`tests/e2e/appInstalado.spec.ts`).
  emulador: import.meta.env.VITE_USAR_EMULADOR === 'true' && import.meta.env.VITE_PWA_NO_EMULADOR !== 'true',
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

/** Quanto esperar a versão nova baixar e instalar, e depois assumir a página, antes de só recarregar. */
const PRAZO_DA_INSTALACAO_MS = 60_000;
const PRAZO_DA_TROCA_MS = 5_000;

const esperar = (ms: number) => new Promise<void>((pronto) => setTimeout(pronto, ms));

/** A versão pronta para assumir: a que já espera ou a do servidor, depois de instalada; `null` se não há outra. */
async function versaoEmEspera(registro: RegistroServiceWorker): Promise<TrabalhadorEmEspera | null> {
  if (registro.waiting) return registro.waiting;
  await registro.update().catch((erro: unknown) => console.warn('PWA: a versão nova não foi procurada.', erro));
  const instalando = registro.installing;
  if (instalando?.state === 'installing') {
    const instalou = new Promise<void>((pronto) => {
      instalando.addEventListener('statechange', () => {
        if (instalando.state !== 'installing') pronto();
      });
    });
    await Promise.race([instalou, esperar(PRAZO_DA_INSTALACAO_MS)]);
  }
  return registro.waiting;
}

/**
 * Ativa a versão nova e recarrega a página nela. Sem o service worker no comando da página (a 1ª visita, ou um
 * navegador sem ele), recarregar basta: o Hosting serve o `index.html` sem cache.
 */
export async function aplicarAtualizacao(): Promise<void> {
  const ambiente = ambienteAtivo ?? ambienteDoNavegador();
  const sw = ambiente.serviceWorker;
  let recarregou = false;
  const recarregar = () => {
    if (recarregou) return;
    recarregou = true;
    ambiente.recarregar?.();
  };
  const nova = registroAtivo && sw?.controller ? await versaoEmEspera(registroAtivo) : null;
  if (!nova || !sw) {
    recarregar();
    return;
  }
  sw.addEventListener('controllerchange', recarregar);
  nova.postMessage({ type: 'SKIP_WAITING' });
  definirDisponivel(false);
  setTimeout(recarregar, PRAZO_DA_TROCA_MS);
}

export function redefinirPwaParaTeste(): void {
  disponivel = false;
  registroAtivo = null;
  ambienteAtivo = null;
  ouvintes.clear();
}
