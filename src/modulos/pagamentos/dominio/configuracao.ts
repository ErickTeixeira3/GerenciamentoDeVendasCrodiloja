// Configuração de taxa e desconto por forma de pagamento (F2-T05; PDVVEN-12, PDVVEN-20; M5; plano §5.2).
import {
  ajusteComValor,
  aplicarBp,
  bp,
  centavos,
  minimo,
  ZERO,
  type Ajuste,
  type Centavos,
} from '@plataforma/dominio/dinheiro';
import type { Registro } from '@plataforma/registros/registro';
import { FORMAS_V1, type FormaDePagamento } from './formas';

/** Um ajuste da forma, ligado ou não. */
export interface AjusteDaForma {
  readonly ativo: boolean;
  readonly ajuste: Ajuste;
}

export interface ConfigDaForma {
  readonly taxa: AjusteDaForma;
  readonly desconto: AjusteDaForma;
}

/** Configuração de todas as formas registradas, pelo id da forma. */
export type ConfigDePagamentos = Readonly<Record<string, ConfigDaForma>>;

/**
 * Uma forma como está gravada em `Configuracoes/formasPagamento` (F13-T01): habilitada ou não, e a taxa e o desconto
 * como foram configurados (o `ativo` é o da chave, mesmo com valor zero; a venda usa `ConfigDePagamentos`).
 */
export interface FormaConfigurada {
  readonly habilitado: boolean;
  readonly taxa: AjusteDaForma;
  readonly desconto: AjusteDaForma;
}

/** As formas gravadas da loja, pelo id da forma (só as que estão no documento). */
export type ConfiguracaoDasFormas = Readonly<Record<string, FormaConfigurada>>;

/** Documento v2 de `Configuracoes/formasPagamento` ou `Versoes/{n}` (`metodos`) → `ConfigDePagamentos`. */
export function configDePagamentosDeDocumentoV2(
  doc: Readonly<Record<string, unknown>> | null | undefined,
  formas: Registro<FormaDePagamento> = FORMAS_V1,
): ConfigDePagamentos {
  const metodos = (doc?.['metodos'] && typeof doc['metodos'] === 'object' ? doc['metodos'] : {}) as Readonly<
    Record<string, Readonly<Record<string, unknown>>>
  >;
  const lerAjuste = (raw: unknown, habilitado: boolean): AjusteDaForma => {
    const a = (raw && typeof raw === 'object' ? raw : {}) as Readonly<Record<string, unknown>>;
    const ativo = habilitado && Boolean(a['ativo']);
    if (a['modo'] === 'valor') {
      const valor = centavos(Math.max(0, Math.round(Number(a['centavos']) || 0)));
      return { ativo: ativo && valor > 0, ajuste: { modo: 'valor', centavos: valor } };
    }
    const percentual = bp(Math.max(0, Math.round(Number(a['bp']) || 0)));
    return { ativo: ativo && percentual > 0, ajuste: { modo: 'percentual', bp: percentual } };
  };
  const saida: Record<string, ConfigDaForma> = {};
  for (const id of formas.chaves()) {
    const m = metodos[id];
    const habilitado = m ? m['habilitado'] !== false : false;
    saida[id] = { taxa: lerAjuste(m?.['taxa'], habilitado), desconto: lerAjuste(m?.['desconto'], habilitado) };
  }
  return saida;
}

const DESLIGADO: AjusteDaForma = { ativo: false, ajuste: { modo: 'percentual', bp: bp(0) } };
const ligadoComValor = ({ ativo, ajuste }: AjusteDaForma): AjusteDaForma => ({
  ativo: ativo && ajusteComValor(ajuste),
  ajuste,
});

/**
 * As formas gravadas → a configuração que a venda usa (F13-T05): todas as formas registradas, as que não estão no
 * documento (ou a loja sem documento) desligadas, e cada ajuste ligado só com a chave e o valor maior que zero, como
 * no PDV de hoje. Antes, o PDV a lia do formato de tela de hoje.
 */
export function configDePagamentosDasFormas(
  gravadas: ConfiguracaoDasFormas | null,
  formas: Registro<FormaDePagamento> = FORMAS_V1,
): ConfigDePagamentos {
  const saida: Record<string, ConfigDaForma> = {};
  for (const id of formas.chaves()) {
    const f = gravadas?.[id];
    saida[id] = f
      ? { taxa: ligadoComValor(f.taxa), desconto: ligadoComValor(f.desconto) }
      : { taxa: DESLIGADO, desconto: DESLIGADO };
  }
  return saida;
}

/** Ajuste ligado da forma (taxa ou desconto), ou `null`. */
export function ajusteLigado(config: ConfigDePagamentos, formaId: string, qual: 'taxa' | 'desconto'): Ajuste | null {
  const a = config[formaId]?.[qual];
  return a?.ativo ? a.ajuste : null;
}

/** Desconto da forma sobre a base (o que sobrou depois das promoções, PDVVEN-12): % arredondado; R$ até a base. */
export function descontoDaForma(config: ConfigDePagamentos, formaId: string, baseCentavos: Centavos): Centavos {
  const a = ajusteLigado(config, formaId, 'desconto');
  if (!a) return ZERO;
  return a.modo === 'percentual' ? aplicarBp(baseCentavos, a.bp) : minimo(baseCentavos, a.centavos);
}

/** Taxa da operadora sobre o total (PDVVEN-20): % do total ou o valor fixo, sem teto. */
export function taxaDaForma(config: ConfigDePagamentos, formaId: string, totalCentavos: Centavos): Centavos {
  const a = ajusteLigado(config, formaId, 'taxa');
  if (!a) return ZERO;
  return a.modo === 'percentual' ? aplicarBp(totalCentavos, a.bp) : a.centavos;
}

/** Texto do ajuste como o PDV mostra hoje: "10%" ou "R$ 2"; `compacto`, no botão da forma: "-10%" ou "-R$2". */
export function textoDoAjusteV1(ajuste: Ajuste, compacto = false): string {
  if (ajuste.modo === 'percentual') return `${compacto ? '-' : ''}${ajuste.bp / 100}%`;
  return `${compacto ? '-R$' : 'R$ '}${ajuste.centavos / 100}`;
}
