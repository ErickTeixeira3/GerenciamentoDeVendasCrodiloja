// O formulário da promoção (F5-T06.c; antes `PromocaoModal.jsx` 23-165; REGRA-23 a REGRA-29), sem React: o estado
// inicial (da promoção editada ou o padrão de hoje: categoria, 3 itens, a cada, R$ 5) e a promoção a gravar, no
// formato de hoje (D-82).
import type { ObjetoDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import type { PromocaoDaTelaV1 } from '../dependencias';

export type TipoDoAlvo = 'categoria' | 'colecao' | 'produto' | 'geral';
export type ModoDeAplicacao = 'lote' | 'atingiu';
export type TipoDoDesconto = 'val' | 'pct';

export interface FormularioDaPromocao {
  readonly nome: string;
  readonly tipoAlvo: TipoDoAlvo;
  readonly alvoIds: readonly string[];
  readonly quantidadeMinima: number;
  readonly modoAplicacao: ModoDeAplicacao;
  readonly tipoDesconto: TipoDoDesconto;
  readonly valorDesconto: string;
  readonly todasOrigens: boolean;
  readonly origemIds: readonly string[];
  readonly ativo: boolean;
}

const PADRAO: FormularioDaPromocao = {
  nome: '',
  tipoAlvo: 'categoria',
  alvoIds: [],
  quantidadeMinima: 3,
  modoAplicacao: 'lote',
  tipoDesconto: 'val',
  valorDesconto: '5',
  todasOrigens: true,
  origemIds: [],
  ativo: true,
};

const ids = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

/** O estado ao abrir: o da promoção editada, ou o padrão de hoje. */
export function formularioInicial(promocao: ObjetoDeTelaV1 | null): FormularioDaPromocao {
  if (!promocao) return PADRAO;
  const origens = ids(promocao['origemIds']);
  const valor = promocao['valorDesconto'];
  return {
    nome: typeof promocao['nome'] === 'string' ? promocao['nome'] : '',
    tipoAlvo: (promocao['tipoAlvo'] as TipoDoAlvo | undefined) || 'categoria',
    alvoIds: ids(promocao['alvoIds']),
    quantidadeMinima: Number(promocao['quantidadeMinima']) || 3,
    modoAplicacao: (promocao['modoAplicacao'] as ModoDeAplicacao | undefined) || 'lote',
    tipoDesconto: (promocao['tipoDesconto'] as TipoDoDesconto | undefined) || 'val',
    valorDesconto: valor !== undefined ? String(valor) : '',
    todasOrigens: origens.length === 0 || origens.includes('todas'),
    origemIds: origens.filter((id) => id !== 'todas'),
    ativo: promocao['ativo'] !== false,
  };
}

export type PromocaoParaGravar =
  { readonly ok: true; readonly promocao: PromocaoDaTelaV1 } | { readonly ok: false; readonly aviso: string };

/** Valida e monta a promoção a gravar, como o `handleSubmit` de hoje. `aviso` é a chave do catálogo. */
export function promocaoParaGravar(f: FormularioDaPromocao): PromocaoParaGravar {
  if (!f.nome.trim()) return { ok: false, aviso: 'promocoes.form.semNome' };
  const quantidade = Math.trunc(f.quantidadeMinima);
  if (Number.isNaN(quantidade) || quantidade <= 0) return { ok: false, aviso: 'promocoes.form.semQuantidade' };
  const valor = Number.parseFloat(String(f.valorDesconto).replace(',', '.'));
  if (Number.isNaN(valor) || valor <= 0) return { ok: false, aviso: 'promocoes.form.semValor' };
  if (f.tipoDesconto === 'pct' && valor > 100) return { ok: false, aviso: 'promocoes.form.acimaDeCem' };
  if (f.tipoAlvo !== 'geral' && f.alvoIds.length === 0) return { ok: false, aviso: 'promocoes.form.semAlvo' };
  if (!f.todasOrigens && f.origemIds.length === 0) return { ok: false, aviso: 'promocoes.form.semOrigem' };
  return {
    ok: true,
    promocao: {
      nome: f.nome.trim(),
      tipoAlvo: f.tipoAlvo,
      alvoIds: f.tipoAlvo === 'geral' ? [] : [...f.alvoIds],
      quantidadeMinima: quantidade,
      modoAplicacao: f.modoAplicacao,
      tipoDesconto: f.tipoDesconto,
      valorDesconto: valor,
      origemIds: f.todasOrigens ? ['todas'] : [...f.origemIds],
      ativo: f.ativo,
    },
  };
}

/** Marca ou desmarca um id numa lista. */
export const alternarId = (lista: readonly string[], id: string): string[] =>
  lista.includes(id) ? lista.filter((x) => x !== id) : [...lista, id];
