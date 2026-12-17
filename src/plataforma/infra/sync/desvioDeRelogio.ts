// Verificação leve do desvio entre o relógio do aparelho e o servidor via header HTTP `Date` (F9-T05).
import { desvioDeRelogioMs, relogioDesajustado } from '../../dominio/datas';

export interface ResultadoDesvioRelogio {
  readonly desajustado: boolean;
  readonly desvioMs: number;
}

export type BuscarCabecalhoData = () => Promise<Date | null>;

/** Lê o cabeçalho `Date` da própria origem sem gerar leituras no Firestore. */
export async function buscarDataDoServidorPorHead(
  fetchImpl: typeof fetch = fetch,
  caminho = '/tema-inicial.js',
): Promise<Date | null> {
  try {
    const resposta = await fetchImpl(caminho, { method: 'HEAD', cache: 'no-store' });
    const cabecalho = resposta.headers.get('date');
    if (!cabecalho) return null;
    const data = new Date(cabecalho);
    return Number.isNaN(data.getTime()) ? null : data;
  } catch {
    return null;
  }
}

export async function conferirDesvioDeRelogio(
  buscarData: BuscarCabecalhoData = () => buscarDataDoServidorPorHead(),
  agora: () => Date = () => new Date(),
): Promise<ResultadoDesvioRelogio> {
  const servidor = await buscarData();
  if (!servidor) return { desajustado: false, desvioMs: 0 };
  const local = agora();
  return {
    desajustado: relogioDesajustado(local, servidor),
    desvioMs: desvioDeRelogioMs(local, servidor),
  };
}
