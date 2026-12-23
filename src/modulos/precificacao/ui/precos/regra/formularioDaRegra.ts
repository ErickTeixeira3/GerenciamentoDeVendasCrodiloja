// O formulário da regra de preço (F5-T06.b, F13-T04; antes `RegraPrecoModal.jsx` 20-306; REGRA-09 a REGRA-17), sem
// React: o estado inicial (da regra editada ou da 1ª origem sem regra), as contagens do rodapé e a regra a gravar, em
// centavos e bp (`DadosDaRegra`). O texto dos preços é o do campo mascarado, lido como hoje (`lerCampoDeReaisV1`; D-81).
import { bpDePercentual, percentualDeBp, type Ajuste, type Centavos } from '@plataforma/dominio/dinheiro';
import { formatarCentavosV1, lerCampoDeReaisV1 } from '@plataforma/dominio/dinheiroLegado';
import type { DadosDaRegra, RegraCadastrada } from '../../../dominio/regra';
import type { ItemComNome } from '../regrasDaTela';

export type TipoDeAjuste = 'pct' | 'val';
export type GrupoDePreco = 'categorias' | 'colecoes' | 'produtos';
export type PrecosDigitados = Readonly<Record<string, string>>;

export interface AjusteDigitado {
  readonly ligado: boolean;
  readonly tipo: TipoDeAjuste;
  readonly texto: string;
}

export interface FormularioDaRegra {
  readonly origemId: string;
  readonly nome: string;
  readonly comissao: AjusteDigitado;
  readonly desconto: AjusteDigitado;
  readonly precos: Readonly<Record<GrupoDePreco, PrecosDigitados>>;
}

const AJUSTE_VAZIO: AjusteDigitado = { ligado: false, tipo: 'pct', texto: '' };

/** O ajuste gravado no campo: o % como número ("12.5") e o valor com a máscara ("R$ 5,00"); zero fica desligado. */
function ajusteGravado(ajuste: Ajuste | null): AjusteDigitado {
  if (ajuste?.modo === 'percentual' && ajuste.bp > 0)
    return { ligado: true, tipo: 'pct', texto: String(percentualDeBp(ajuste.bp)) };
  if (ajuste?.modo === 'valor' && ajuste.centavos > 0)
    return { ligado: true, tipo: 'val', texto: formatarCentavosV1(ajuste.centavos) };
  return AJUSTE_VAZIO;
}

const precosGravados = (precos: Readonly<Record<string, Centavos>>): PrecosDigitados =>
  Object.fromEntries(Object.entries(precos).map(([id, preco]) => [id, formatarCentavosV1(preco)]));

/** As origens que ainda podem receber uma regra (na edição, a da própria regra também). */
export function origensDisponiveis<O extends ItemComNome>(
  origens: readonly O[],
  regras: readonly RegraCadastrada[],
  regra: RegraCadastrada | null,
): O[] {
  const usadas = new Set(regras.filter((r) => !regra || r.id !== regra.id).map((r) => r.origemId));
  return origens.filter((o) => !usadas.has(o.id));
}

/** O estado ao abrir: o da regra editada ou, numa nova, a 1ª origem sem regra. */
export function formularioInicial(
  regra: RegraCadastrada | null,
  origens: readonly ItemComNome[],
  regras: readonly RegraCadastrada[],
): FormularioDaRegra {
  if (!regra) {
    const usadas = new Set(regras.map((r) => r.origemId));
    return {
      origemId: origens.find((o) => !usadas.has(o.id))?.id ?? '',
      nome: '',
      comissao: AJUSTE_VAZIO,
      desconto: AJUSTE_VAZIO,
      precos: { categorias: {}, colecoes: {}, produtos: {} },
    };
  }
  return {
    origemId: regra.origemId,
    nome: regra.nome,
    comissao: ajusteGravado(regra.comissao),
    desconto: ajusteGravado(regra.descontoPadrao),
    precos: {
      categorias: precosGravados(regra.precosPorCategoria),
      colecoes: precosGravados(regra.precosPorColecao),
      produtos: precosGravados(regra.precosPorProduto),
    },
  };
}

/** Quantos preços do grupo valem (maiores que zero). */
export const precosValidos = (precos: PrecosDigitados) =>
  Object.values(precos).filter((p) => lerCampoDeReaisV1(p) > 0).length;

function precosParaGravar(precos: PrecosDigitados): Record<string, Centavos> {
  const saida: Record<string, Centavos> = {};
  for (const [id, texto] of Object.entries(precos)) {
    const preco = lerCampoDeReaisV1(texto);
    if (preco > 0) saida[id] = preco;
  }
  return saida;
}

function ajusteParaGravar(ajuste: AjusteDigitado): Ajuste | null | 'invalido' | 'acimaDeCem' {
  if (!ajuste.ligado) return null;
  if (ajuste.tipo === 'val') {
    const valor = lerCampoDeReaisV1(ajuste.texto);
    return valor > 0 ? { modo: 'valor', centavos: valor } : 'invalido';
  }
  const percentual = Number.parseFloat(String(ajuste.texto).replace(',', '.'));
  if (Number.isNaN(percentual) || percentual <= 0) return 'invalido';
  if (percentual > 100) return 'acimaDeCem';
  return { modo: 'percentual', bp: bpDePercentual(percentual) };
}

export type RegraParaGravar =
  | { readonly ok: true; readonly regra: DadosDaRegra; readonly nomeDaOrigem: string }
  | { readonly ok: false; readonly aviso: string; readonly voltarAoGeral: boolean };

/** Valida e monta a regra a gravar, como o `handleSave` de hoje. `aviso` é a chave do catálogo. */
export function regraParaGravar(
  formulario: FormularioDaRegra,
  origens: readonly ItemComNome[],
  regra: RegraCadastrada | null,
): RegraParaGravar {
  if (!formulario.origemId) return { ok: false, aviso: 'precos.regra.semOrigem', voltarAoGeral: false };
  const comissao = ajusteParaGravar(formulario.comissao);
  if (comissao === 'invalido') return { ok: false, aviso: 'precos.regra.comissaoInvalida', voltarAoGeral: true };
  if (comissao === 'acimaDeCem') return { ok: false, aviso: 'precos.regra.comissaoAcimaDeCem', voltarAoGeral: true };
  const desconto = ajusteParaGravar(formulario.desconto);
  if (desconto === 'invalido') return { ok: false, aviso: 'precos.regra.descontoInvalido', voltarAoGeral: true };
  if (desconto === 'acimaDeCem') return { ok: false, aviso: 'precos.regra.descontoAcimaDeCem', voltarAoGeral: true };

  const nome = origens.find((o) => o.id === formulario.origemId)?.nome || 'Origem';
  return {
    ok: true,
    nomeDaOrigem: nome,
    regra: {
      origemId: formulario.origemId,
      nome: formulario.nome.trim() || `Regra - ${nome}`,
      ativo: regra ? regra.ativo : true,
      comissao,
      descontoPadrao: desconto,
      precosPorCategoria: precosParaGravar(formulario.precos.categorias),
      precosPorColecao: precosParaGravar(formulario.precos.colecoes),
      precosPorProduto: precosParaGravar(formulario.precos.produtos),
    },
  };
}
