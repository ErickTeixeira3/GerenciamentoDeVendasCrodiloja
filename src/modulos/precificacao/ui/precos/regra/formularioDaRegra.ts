// O formulário da regra de preço (F5-T06.b; antes `RegraPrecoModal.jsx` 20-306; REGRA-09 a REGRA-17), sem React: o
// estado inicial (da regra editada ou da 1ª origem sem regra), as contagens do rodapé e a regra a gravar, no formato
// de hoje (D-82). O texto dos preços é o do campo mascarado; o número é lido como hoje (`lerCampoDeReaisV1`).
import { reaisDeCentavos } from '@plataforma/dominio/dinheiro';
import { formatarReaisV1, lerCampoDeReaisV1 } from '@plataforma/dominio/dinheiroLegado';
import type { ListaDeTelaV1, ObjetoDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import type { RegraDaTelaV1 } from '../dependencias';

export type TipoDeAjuste = 'pct' | 'val';
export type GrupoDePreco = 'categorias' | 'colecoes' | 'produtos';
export type PrecosDigitados = Readonly<Record<string, string>>;

export interface AjusteDigitado {
  readonly ligado: boolean;
  readonly tipo: TipoDeAjuste;
  readonly texto: string;
}

export interface FormularioDaRegra {
  readonly eventoId: string;
  readonly nomeRegra: string;
  readonly comissao: AjusteDigitado;
  readonly desconto: AjusteDigitado;
  readonly precos: Readonly<Record<GrupoDePreco, PrecosDigitados>>;
}

const CAMPO_DO_GRUPO: Readonly<Record<GrupoDePreco, string>> = {
  categorias: 'precosPorCategoria',
  colecoes: 'precosPorColecao',
  produtos: 'precosPorProduto',
};

const AJUSTE_VAZIO: AjusteDigitado = { ligado: false, tipo: 'pct', texto: '' };

/** O número de um texto de preço (ou de um número gravado), como o `parseCurrency` de hoje. */
export const reaisDoTexto = (valor: unknown): number =>
  typeof valor === 'number' ? valor : reaisDeCentavos(lerCampoDeReaisV1(valor ? String(valor) : ''));

const texto = (v: unknown) => (typeof v === 'string' ? v : '');
const mapa = (v: unknown): Readonly<Record<string, unknown>> =>
  v && typeof v === 'object' ? (v as Record<string, unknown>) : {};

function ajusteGravado(valor: unknown): AjusteDigitado {
  const ajuste = mapa(valor);
  if (!((ajuste['valor'] as number) > 0)) return AJUSTE_VAZIO;
  const tipo: TipoDeAjuste = ajuste['tipo'] === 'val' ? 'val' : 'pct';
  const numero = ajuste['valor'];
  return {
    ligado: true,
    tipo,
    texto: ajuste['tipo'] === 'val' ? formatarReaisV1(reaisDoTexto(numero)) : String(numero),
  };
}

function precosGravados(valor: unknown): PrecosDigitados {
  const saida: Record<string, string> = {};
  for (const [id, preco] of Object.entries(mapa(valor))) {
    if (preco !== undefined && preco !== null && preco !== '') saida[id] = formatarReaisV1(reaisDoTexto(preco));
  }
  return saida;
}

/** As origens que ainda podem receber uma regra (na edição, a da própria regra também). */
export function origensDisponiveis(origens: ListaDeTelaV1, regras: ListaDeTelaV1, regra: ObjetoDeTelaV1 | null) {
  const usadas = new Set(regras.filter((r) => !regra || r.id !== regra.id).map((r) => r['eventoId']));
  return origens.filter((o) => !usadas.has(o.id));
}

/** O estado ao abrir: o da regra editada ou, numa nova, a 1ª origem sem regra. */
export function formularioInicial(
  regra: ObjetoDeTelaV1 | null,
  origens: ListaDeTelaV1,
  regras: ListaDeTelaV1,
): FormularioDaRegra {
  if (!regra) {
    const usadas = new Set(regras.map((r) => r['eventoId']));
    return {
      eventoId: origens.find((o) => !usadas.has(o.id))?.id ?? '',
      nomeRegra: '',
      comissao: AJUSTE_VAZIO,
      desconto: AJUSTE_VAZIO,
      precos: { categorias: {}, colecoes: {}, produtos: {} },
    };
  }
  return {
    eventoId: texto(regra['eventoId']),
    nomeRegra: texto(regra['nomeRegra']),
    comissao: ajusteGravado(regra['comissaoPadrao']),
    desconto: ajusteGravado(regra['descontoPadrao']),
    precos: {
      categorias: precosGravados(regra[CAMPO_DO_GRUPO.categorias]),
      colecoes: precosGravados(regra[CAMPO_DO_GRUPO.colecoes]),
      produtos: precosGravados(regra[CAMPO_DO_GRUPO.produtos]),
    },
  };
}

/** Quantos preços do grupo valem (maiores que zero). */
export const precosValidos = (precos: PrecosDigitados) =>
  Object.values(precos).filter((p) => reaisDoTexto(p) > 0).length;

function precosParaGravar(precos: PrecosDigitados): Record<string, number> {
  const saida: Record<string, number> = {};
  for (const [id, preco] of Object.entries(precos)) {
    const numero = reaisDoTexto(preco);
    if (numero > 0) saida[id] = numero;
  }
  return saida;
}

function ajusteParaGravar(
  ajuste: AjusteDigitado,
): { tipo: TipoDeAjuste; valor: number } | null | 'invalido' | 'acimaDeCem' {
  if (!ajuste.ligado) return null;
  const valor =
    ajuste.tipo === 'val' ? reaisDoTexto(ajuste.texto) : Number.parseFloat(String(ajuste.texto).replace(',', '.'));
  if (Number.isNaN(valor) || valor <= 0) return 'invalido';
  if (ajuste.tipo === 'pct' && valor > 100) return 'acimaDeCem';
  return { tipo: ajuste.tipo, valor };
}

export type RegraParaGravar =
  | { readonly ok: true; readonly regra: RegraDaTelaV1; readonly nomeDaOrigem: string }
  | { readonly ok: false; readonly aviso: string; readonly voltarAoGeral: boolean };

/** Valida e monta a regra a gravar, como o `handleSave` de hoje. `aviso` é a chave do catálogo. */
export function regraParaGravar(
  formulario: FormularioDaRegra,
  origens: ListaDeTelaV1,
  regra: ObjetoDeTelaV1 | null,
): RegraParaGravar {
  if (!formulario.eventoId) return { ok: false, aviso: 'precos.regra.semOrigem', voltarAoGeral: false };
  const comissao = ajusteParaGravar(formulario.comissao);
  if (comissao === 'invalido') return { ok: false, aviso: 'precos.regra.comissaoInvalida', voltarAoGeral: true };
  if (comissao === 'acimaDeCem') return { ok: false, aviso: 'precos.regra.comissaoAcimaDeCem', voltarAoGeral: true };
  const desconto = ajusteParaGravar(formulario.desconto);
  if (desconto === 'invalido') return { ok: false, aviso: 'precos.regra.descontoInvalido', voltarAoGeral: true };
  if (desconto === 'acimaDeCem') return { ok: false, aviso: 'precos.regra.descontoAcimaDeCem', voltarAoGeral: true };

  const nome = texto(origens.find((o) => o.id === formulario.eventoId)?.['nome']) || 'Origem';
  return {
    ok: true,
    nomeDaOrigem: nome,
    regra: {
      eventoId: formulario.eventoId,
      eventoNome: nome,
      origemId: formulario.eventoId,
      origemNome: nome,
      nomeRegra: formulario.nomeRegra.trim() || `Regra - ${nome}`,
      ativo: regra ? regra['ativo'] !== false : true,
      comissaoPadrao: comissao,
      descontoPadrao: desconto,
      precosPorCategoria: precosParaGravar(formulario.precos.categorias),
      precosPorColecao: precosParaGravar(formulario.precos.colecoes),
      precosPorProduto: precosParaGravar(formulario.precos.produtos),
    },
  };
}
