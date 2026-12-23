// O formulário das formas de pagamento (F13-T04; REGRA-30 a REGRA-33), sem React: das formas gravadas (as entidades)
// ao que a aba edita, e do que foi digitado à configuração a gravar, em centavos e bp (`ConfigDePagamentos`). Cada
// ajuste é editado como hoje: ligado ou não, "% | R$" e o número digitado (D-81). Uma forma registrada que não está no
// documento, ou a loja sem o documento, aparece desligada.
import { bpDePercentual, centavosDeReais, percentualDeBp, reaisDeCentavos } from '@plataforma/dominio/dinheiro';
import type {
  AjusteDaForma,
  ConfigDaForma,
  ConfigDePagamentos,
  ConfiguracaoDasFormas,
} from '../../dominio/configuracao';
import { FORMAS_V1 } from '../../dominio/formas';

/** O registro das formas (o `Registro` da plataforma fica fora do alcance da `ui`). */
type FormasRegistradas = typeof FORMAS_V1;

export type TipoDoAjusteDaForma = 'pct' | 'val';

/** Um ajuste como a aba o edita: ligado ou não, o tipo e o número digitado (% ou reais). */
export interface AjusteDigitadoDaForma {
  readonly ativo: boolean;
  readonly tipo: TipoDoAjusteDaForma;
  readonly valor: number;
}

export interface FormaDigitada {
  readonly taxa: AjusteDigitadoDaForma;
  readonly desconto: AjusteDigitadoDaForma;
}

export type FormasDigitadas = Readonly<Record<string, FormaDigitada>>;

const DESLIGADO: AjusteDigitadoDaForma = { ativo: false, tipo: 'pct', valor: 0 };

const ajusteDigitado = ({ ativo, ajuste }: AjusteDaForma): AjusteDigitadoDaForma =>
  ajuste.modo === 'percentual'
    ? { ativo, tipo: 'pct', valor: percentualDeBp(ajuste.bp) }
    : { ativo, tipo: 'val', valor: reaisDeCentavos(ajuste.centavos) };

/** As formas registradas, como estão gravadas (a chave `ativo` mesmo com valor zero); sem documento, desligadas. */
export function formasDigitadas(
  gravadas: ConfiguracaoDasFormas | null,
  formas: FormasRegistradas = FORMAS_V1,
): FormasDigitadas {
  const saida: Record<string, FormaDigitada> = {};
  for (const id of formas.chaves()) {
    const f = gravadas?.[id];
    saida[id] = f
      ? { taxa: ajusteDigitado(f.taxa), desconto: ajusteDigitado(f.desconto) }
      : { taxa: DESLIGADO, desconto: DESLIGADO };
  }
  return saida;
}

/** Ligado só com a chave e o valor maior que zero, como no PDV de hoje. */
const ajusteParaGravar = ({ ativo, tipo, valor }: AjusteDigitadoDaForma): AjusteDaForma => ({
  ativo: ativo && valor > 0,
  ajuste:
    tipo === 'pct'
      ? { modo: 'percentual', bp: bpDePercentual(valor) }
      : { modo: 'valor', centavos: centavosDeReais(valor) },
});

/** O que foi digitado → a configuração a gravar, de todas as formas registradas. */
export function formasParaGravar(
  digitadas: FormasDigitadas,
  formas: FormasRegistradas = FORMAS_V1,
): ConfigDePagamentos {
  const saida: Record<string, ConfigDaForma> = {};
  for (const id of formas.chaves()) {
    const f = digitadas[id];
    saida[id] = {
      taxa: ajusteParaGravar(f?.taxa ?? DESLIGADO),
      desconto: ajusteParaGravar(f?.desconto ?? DESLIGADO),
    };
  }
  return saida;
}
