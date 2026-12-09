// Configuração de taxa e desconto por forma de pagamento (F2-T05; PDVVEN-12, PDVVEN-20; M5; plano §5.2).
import { aplicarBp, minimo, ZERO, type Ajuste, type Centavos } from '@plataforma/dominio/dinheiro';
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
