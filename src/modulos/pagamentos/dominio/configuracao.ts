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
import { ajusteDeLegado } from '@plataforma/dominio/dinheiroLegado';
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

/** `{ ativo, tipo, valor }`, como a tela de configuração edita e grava hoje. */
export interface AjusteV1 {
  readonly ativo: boolean;
  readonly tipo: string;
  readonly valor: number | string;
}

export interface ConfigDaFormaV1 {
  readonly taxa: AjusteV1;
  readonly desconto: AjusteV1;
}

const desligadoV1 = (): AjusteV1 => ({ ativo: false, tipo: 'pct', valor: 0 });

type ConfigGravada = Readonly<Record<string, unknown>>;

/** Desconto de uma forma no formato misturado de hoje: o novo (`desconto`) ou o antigo (`ativo`, `tipo`, `valor`). */
function descontoV1(d: ConfigGravada): AjusteV1 {
  if (d['desconto']) return d['desconto'] as AjusteV1;
  if (d['valor'] === undefined) return desligadoV1();
  return {
    ativo: Boolean(d['ativo']),
    tipo: (d['tipo'] as string | undefined) || 'pct',
    valor: (d['valor'] as number | string) || 0,
  };
}

/**
 * Normaliza o documento `Configuracoes/formasPagamento` de hoje, que mistura dois formatos (M5, REGRA-32): o novo,
 * `{ forma: { taxa, desconto } }`, e o antigo, `{ forma: { ativo, tipo, valor } }` (só desconto). Uma forma sem
 * configuração fica desligada. É a regra da tela de configuração; para o cálculo, as outras 3 cópias de hoje
 * (`cfg.desconto || cfg` no PDV) dão o mesmo resultado, porque só aplicam com `ativo` e `valor > 0`.
 */
export function normalizarFormasV1(
  doc: unknown,
  formas: Registro<FormaDePagamento> = FORMAS_V1,
): Record<string, ConfigDaFormaV1> {
  const fonte = (doc && typeof doc === 'object' ? doc : {}) as Readonly<Record<string, ConfigGravada | undefined>>;
  const saida: Record<string, ConfigDaFormaV1> = {};
  for (const id of formas.chaves()) {
    const d = fonte[id];
    saida[id] = d
      ? { taxa: (d['taxa'] as AjusteV1 | undefined) || desligadoV1(), desconto: descontoV1(d) }
      : { taxa: desligadoV1(), desconto: desligadoV1() };
  }
  return saida;
}

/** Ligado só com `ativo` e `valor > 0`, como no PDV de hoje. */
const ajusteDaFormaDeV1 = (a: AjusteV1): AjusteDaForma => ({
  ativo: Boolean(a.ativo) && Number(a.valor) > 0,
  ajuste: ajusteDeLegado(a.tipo, a.valor),
});

/** Documento de hoje → configuração do domínio (centavos e bp). */
export function configDePagamentosDeLegado(
  doc: unknown,
  formas: Registro<FormaDePagamento> = FORMAS_V1,
): ConfigDePagamentos {
  const saida: Record<string, ConfigDaForma> = {};
  for (const [id, c] of Object.entries(normalizarFormasV1(doc, formas))) {
    saida[id] = { taxa: ajusteDaFormaDeV1(c.taxa), desconto: ajusteDaFormaDeV1(c.desconto) };
  }
  return saida;
}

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
 * no PDV de hoje. É o que o PDV lia do formato de tela v1 (`configDePagamentosDeLegado` sobre o `formasParaTelaV1`).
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
