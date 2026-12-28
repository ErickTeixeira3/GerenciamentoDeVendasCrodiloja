// O medidor do custo do aparelho no Firestore (F14-T04.a; plano §10, DoD-17): conta, por coleção, os documentos que o
// servidor cobraria como leitura, os pedidos que abrem uma consulta e as escritas, para medir cada fluxo no emulador.
// Só existe no modo `emulator`: no build de produção, `MEDINDO` é `false` e as funções não fazem nada.
// As leituras das regras (`get` e `exists`) não passam pelo aparelho: a projeção as conta pelos pedidos.
import type { DocumentSnapshot, QuerySnapshot } from 'firebase/firestore';

// Fora do Vite (os scripts de `scripts/admin`, no Node), não há `import.meta.env`.
export const MEDINDO = typeof import.meta.env !== 'undefined' && import.meta.env.MODE === 'emulator';

/** O que foi medido, por origem (a chave da coleção). */
export interface MedicaoDeCusto {
  readonly leituras: Readonly<Record<string, number>>;
  readonly pedidos: Readonly<Record<string, number>>;
  readonly escritas: Readonly<Record<string, number>>;
}

type Retrato = Pick<QuerySnapshot, 'metadata' | 'size' | 'docChanges'> | Pick<DocumentSnapshot, 'metadata'>;

const ehConsulta = (r: Retrato): r is Pick<QuerySnapshot, 'metadata' | 'size' | 'docChanges'> => 'size' in r;

export function criarMedidorDeCusto() {
  let leituras: Record<string, number> = {};
  let pedidos: Record<string, number> = {};
  let escritas: Record<string, number> = {};
  const somar = (alvo: Record<string, number>, origem: string, n: number) => {
    alvo[origem] = (alvo[origem] ?? 0) + n;
  };
  const leitura = (origem: string, n: number, pedido: boolean) => {
    somar(leituras, origem, n);
    if (pedido) somar(pedidos, origem, 1);
  };
  return {
    /** Uma consulta ou leitura avulsa: o resultado inteiro (uma consulta vazia custa 1), se veio do servidor. */
    leitura(origem: string, retrato: Retrato): void {
      if (!retrato.metadata.fromCache) leitura(origem, ehConsulta(retrato) ? Math.max(1, retrato.size) : 1, true);
    },
    /** Uma contagem no servidor: 1 leitura a cada 1.000 entradas do índice, no mínimo 1. */
    contagem(origem: string, quantos: number): void {
      leitura(origem, Math.max(1, Math.ceil(quantos / 1000)), true);
    },
    /**
     * Um listener: o 1º retrato, do cache ou do servidor, conta o resultado inteiro, como uma consulta nova. É o que o
     * servidor cobra ao abrir o app depois de 30 minutos sem ouvir, mesmo com o cache, que o SDK não avisa quando o
     * servidor só confirma o cache. Os retratos seguintes contam só o que chegou ou mudou no servidor: a escrita do
     * próprio aparelho conta na confirmação, e não no retrato local (`hasPendingWrites`).
     */
    ouvinte(origem: string): (retrato: Retrato) => void {
      let primeiro = true;
      return (retrato) => {
        if (primeiro) {
          primeiro = false;
          leitura(origem, ehConsulta(retrato) ? Math.max(1, retrato.size) : 1, true);
          return;
        }
        if (retrato.metadata.fromCache) return;
        const mudados = ehConsulta(retrato)
          ? retrato.docChanges().filter((m) => m.type !== 'removed' && !m.doc.metadata.hasPendingWrites).length
          : Number(!retrato.metadata.hasPendingWrites);
        if (mudados > 0) leitura(origem, mudados, false);
      };
    },
    escrita(origem: string): void {
      somar(escritas, origem, 1);
    },
    ler(): MedicaoDeCusto {
      return { leituras: { ...leituras }, pedidos: { ...pedidos }, escritas: { ...escritas } };
    },
    zerar(): void {
      leituras = {};
      pedidos = {};
      escritas = {};
    },
  };
}

type Medidor = ReturnType<typeof criarMedidorDeCusto>;

const medidor: Medidor | null = MEDINDO ? criarMedidorDeCusto() : null;
const nada = () => undefined;

export const medirLeitura = (origem: string, retrato: Retrato) => medidor?.leitura(origem, retrato);
export const medirContagem = (origem: string, quantos: number) => medidor?.contagem(origem, quantos);
export const medirOuvinte = (origem: string): ((retrato: Retrato) => void) => medidor?.ouvinte(origem) ?? nada;
export const medirEscrita = (origem: string) => medidor?.escrita(origem);

// O E2E lê e zera a medição pela página (`tests/e2e/custoDeLeituras.spec.ts`).
if (medidor && typeof window !== 'undefined') {
  Object.assign(window, { __crodilojaCusto: { ler: medidor.ler, zerar: medidor.zerar } });
}
