// O documento `Configuracoes/formasPagamento` no formato v1 → configuração do domínio (F2-T05; M5, REGRA-32; F13-T07:
// saiu do `src/modulos/pagamentos/dominio/configuracao.ts`, D-97, C). Só as migrações (M011 e o `checkoutLegado.ts`), o
// golden master e os testes do formato v1 o usam; o app lê o documento v2 e as formas gravadas.
import {
  criarFormasV1,
  type AjusteDaForma,
  type ConfigDaForma,
  type ConfigDePagamentos,
  type FormaDePagamento,
} from '@modulos/pagamentos/publico/dominio';
import type { Registro } from '@plataforma/registros/registro';
import { ajusteDeLegado } from './dinheiro';

/** As formas da v1, congeladas: o formato v1 só conhece estas (F14-T02.b: o app usa o registro montado). */
const FORMAS_V1 = criarFormasV1().congelar();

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
