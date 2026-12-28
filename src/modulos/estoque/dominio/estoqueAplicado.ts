// O que uma venda baixa do estoque (`estoqueAplicado`, F2-T13; D-43, D-61; E-11 e E-13 preparadas; plano §5.2).
//
// - O tipo do produto decide as variantes baixadas (um kit baixaria os componentes): `estoqueAplicado` não precisa
//   espelhar as linhas da venda.
// - Cada variante que controla lote passa pela política de saída de lote (FEFO, quando for construída); hoje só existe
//   `sem_lote`, e nenhuma variante controla lote (`loteId: null`).
// Só o ponto de encaixe: a venda v2 usa isto a partir da F6.
import { criarRegistro, type Registro } from '@plataforma/registros/registro';
import { quantidade, type Quantidade } from '@plataforma/dominio/quantidade';
import { tipoDoProduto, type ProdutoParaBaixa, type TipoDeProduto } from '@modulos/catalogo/publico/dominio';

export interface ItemDoEstoqueAplicado {
  readonly varianteId: string;
  readonly depositoId: string;
  readonly loteId: string | null;
  readonly quantidade: Quantidade;
}

export interface LoteDisponivel {
  readonly loteId: string;
  readonly validade: Date | null;
  readonly disponivel: Quantidade;
}

export interface PoliticaDeSaidaDeLote {
  /** De quais lotes sai a quantidade (a soma é a quantidade pedida; `loteId: null` = sem lote). */
  escolher(
    quantidade: Quantidade,
    lotes: readonly LoteDisponivel[],
  ): { readonly loteId: string | null; readonly quantidade: Quantidade }[];
}

export const POLITICA_PADRAO = 'sem_lote';

export function criarPoliticasDeLoteV1(): Registro<PoliticaDeSaidaDeLote> {
  return criarRegistro<PoliticaDeSaidaDeLote>('estoque.politicasDeLote').registrar(POLITICA_PADRAO, {
    escolher: (q) => [{ loteId: null, quantidade: q }],
  });
}

export interface LinhaParaBaixa {
  readonly produto: ProdutoParaBaixa;
  readonly varianteId: string;
  readonly quantidade: Quantidade;
}

/**
 * Os registros da baixa, montados na raiz de composição (F14-T02.b, plano §4.8): um tipo de produto ou uma política
 * de lote nova entra registrando-se lá.
 */
export interface RegistrosDaBaixa {
  readonly tipos: Registro<TipoDeProduto>;
  readonly politicas: Registro<PoliticaDeSaidaDeLote>;
}

export interface ContextoDaBaixa extends RegistrosDaBaixa {
  readonly depositoId: string;
  /** A variante controla lote? (`variantes[].controlaLote`; hoje sempre `false`). */
  readonly controlaLote: (varianteId: string) => boolean;
  readonly lotesDisponiveis?: (varianteId: string) => readonly LoteDisponivel[];
  readonly politica?: string;
}

/**
 * `estoqueAplicado` de uma venda: passa cada linha pelo tipo do produto e, quando a variante controla lote, pela
 * política de saída; junta o que cai na mesma (variante, depósito, lote), na ordem em que aparece.
 */
export function planejarEstoqueAplicado(
  linhas: readonly LinhaParaBaixa[],
  contexto: ContextoDaBaixa,
): ItemDoEstoqueAplicado[] {
  const { tipos, politicas } = contexto;
  const politica = politicas.exigir(contexto.politica ?? POLITICA_PADRAO);
  const semLote = politicas.exigir(POLITICA_PADRAO);
  const itens = new Map<string, ItemDoEstoqueAplicado>();
  for (const linha of linhas) {
    for (const baixa of tipoDoProduto(linha.produto, tipos).baixa(linha.produto, linha.varianteId, linha.quantidade)) {
      const porLote = contexto.controlaLote(baixa.varianteId)
        ? politica.escolher(baixa.quantidade, contexto.lotesDisponiveis?.(baixa.varianteId) ?? [])
        : semLote.escolher(baixa.quantidade, []);
      for (const parte of porLote) {
        const chave = JSON.stringify([baixa.varianteId, parte.loteId]);
        const anterior = itens.get(chave)?.quantidade ?? 0;
        itens.set(chave, {
          varianteId: baixa.varianteId,
          depositoId: contexto.depositoId,
          loteId: parte.loteId,
          quantidade: quantidade(anterior + parte.quantidade),
        });
      }
    }
  }
  return [...itens.values()];
}
