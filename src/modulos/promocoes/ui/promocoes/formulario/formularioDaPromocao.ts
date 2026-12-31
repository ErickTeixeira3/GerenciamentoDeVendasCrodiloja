// O formulário da promoção (F5-T06.c, F13-T04; antes `PromocaoModal.jsx` 23-165; REGRA-23 a REGRA-29), sem React: o
// estado inicial (da promoção editada ou o padrão de hoje: categoria, 3 itens, a cada, R$ 5) e a promoção a gravar
// (`DadosDaPromocao`): o desconto em centavos ou bp e as origens com `null` para "todas" (sem o sentinela `['todas']`).
// O valor do desconto continua digitado em reais ou em % (D-81).
import {
  bpDePercentual,
  centavosDeReais,
  percentualDeBp,
  reaisDeCentavos,
  type Ajuste,
} from '@plataforma/dominio/dinheiro';
import type { DadosDaPromocao, PromocaoCadastrada } from '../../../dominio/promocao';

export type TipoDoAlvo = 'categoria' | 'colecao' | 'produto' | 'geral';
/** Os modos que o formulário oferece. O de uma promoção gravada por outra versão do app fica como está (AF-76). */
export const MODOS_DO_FORMULARIO: readonly string[] = ['lote', 'atingiu'];
export type TipoDoDesconto = 'val' | 'pct';

export interface FormularioDaPromocao {
  readonly nome: string;
  readonly tipoAlvo: TipoDoAlvo;
  readonly alvoIds: readonly string[];
  readonly quantidadeMinima: number;
  readonly modoAplicacao: string;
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

/** O desconto como o campo o mostra: o % ("12.5") ou os reais ("5"), sem máscara. */
const valorDoDesconto = (desconto: Ajuste): string =>
  String(desconto.modo === 'percentual' ? percentualDeBp(desconto.bp) : reaisDeCentavos(desconto.centavos));

/** O estado ao abrir: o da promoção editada, ou o padrão de hoje. */
export function formularioInicial(promocao: PromocaoCadastrada | null): FormularioDaPromocao {
  if (!promocao) return PADRAO;
  const origens = promocao.origemIds ?? [];
  return {
    nome: promocao.nome,
    tipoAlvo: (promocao.tipoAlvo as TipoDoAlvo) || 'categoria',
    alvoIds: [...promocao.alvoIds],
    quantidadeMinima: promocao.quantidadeMinima || 3,
    modoAplicacao: promocao.modoAplicacao || 'lote',
    tipoDesconto: promocao.desconto.modo === 'percentual' ? 'pct' : 'val',
    valorDesconto: valorDoDesconto(promocao.desconto),
    todasOrigens: origens.length === 0,
    origemIds: [...origens],
    ativo: promocao.ativo,
  };
}

export type PromocaoParaGravar =
  { readonly ok: true; readonly promocao: DadosDaPromocao } | { readonly ok: false; readonly aviso: string };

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
      desconto:
        f.tipoDesconto === 'val'
          ? { modo: 'valor', centavos: centavosDeReais(valor) }
          : { modo: 'percentual', bp: bpDePercentual(valor) },
      origemIds: f.todasOrigens ? null : [...f.origemIds],
      ativo: f.ativo,
    },
  };
}

/** Marca ou desmarca um id numa lista. */
export const alternarId = (lista: readonly string[], id: string): string[] =>
  lista.includes(id) ? lista.filter((x) => x !== id) : [...lista, id];
