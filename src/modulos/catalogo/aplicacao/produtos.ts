// Casos de uso do produto (F14-T07.b; AF-33, §4.1 a §4.3, D-72): as regras que estavam no repositório v2 do catálogo
// (`infra/repositoriosV2.ts`), que agora só liga as portas e lê. Criar confere a foto, os limites do plano (o produto e,
// com foto, a foto) e o estoque inicial inteiro, e grava num lote só o produto simples com a variante única, o custo com
// o histórico, a foto, o uso e o acerto do estoque. Editar recusa o formulário desatualizado (`concorrencia.conflito`,
// F11-T07.c, AF-10), muda a foto só quando o formulário a mudou (em transação, conferindo o limite da foto que volta) e
// acrescenta ao histórico o custo que mudou (só para quem vê custo, D-29). Excluir e restaurar levam a foto junto
// (decisão 2b) e acertam o uso do plano na mesma gravação (D-59). O formato gravado é o de sempre.
import { DOCUMENTO_INEXISTENTE, gravarNoLote, type EntidadesV2 } from '@plataforma/aplicacao/documentosV2';
import type { LimitesDoPlano } from '@plataforma/aplicacao/limites';
import type { ContadorDeUso, GeradorDeId, Relogio } from '@plataforma/aplicacao/portas';
import type { Dados, Escritas, UnidadeDeTrabalho } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { centavos } from '@plataforma/dominio/dinheiro';
import { erroApp, falha, sucesso, type Result } from '@plataforma/dominio/erros';
import { nomeDeBusca } from '@plataforma/dominio/texto';
import type { DadosDoProduto, Produto } from '../dominio/entidades';

/** Quantidade do formulário que não é inteira. */
export const ESTOQUE_INVALIDO = 'catalogo.estoqueInvalido';

/**
 * O acerto do campo de estoque do formulário (até a F7-T08, A4), gravado pelo estoque no lote do produto. Devolve o que
 * o estoque faz depois da gravação (publicar o evento dele, D-69).
 */
export type AcertoDoCatalogo = (
  escritas: Escritas,
  acerto: { readonly produtoId: string; readonly varianteId: string; readonly delta: number; readonly motivo: string },
) => () => void;

/**
 * A porta do estoque que o catálogo recebe do `app/` (o `paraOCatalogo` do estoque v2). Os saldos da tela são uma
 * coleção da sessão do próprio estoque desde a F13-T01 (um listener por coleção, §4.4).
 */
export interface EstoqueDoCatalogoV2 {
  /** Lê o depósito padrão da loja e devolve quem grava o acerto; sem depósito padrão, falha. */
  prepararAcerto(): Promise<Result<AcertoDoCatalogo>>;
}

export interface MedidasDaFoto {
  readonly bytes: number;
  readonly largura: number;
  readonly altura: number;
}

/** A foto do produto (D-21), implementada na infra (`fotoV2.ts`). */
export interface FotoDoProduto {
  /** Confere o formato e o tamanho e mede; a foto recusada falha com `catalogo.fotoInvalida`. */
  medir(dataUrl: string): Result<MedidasDaFoto>;
  /** A miniatura que o produto guarda: a que o aparelho gerou ou a própria foto, se couber; senão, `null`. */
  miniatura(foto: string, daTela: string | null | undefined): string | null;
}

export interface DependenciasDosProdutos {
  readonly unidadeDeTrabalho: UnidadeDeTrabalho;
  readonly relogio: Relogio;
  readonly geradorDeId: GeradorDeId;
  readonly contadorDeUso: ContadorDeUso;
  readonly limites: LimitesDoPlano;
  /** `Produtos` (versionada), `ProdutosCustos` (o histórico só acrescenta) e `FotosProdutos`. */
  readonly produtos: EntidadesV2;
  readonly custos: EntidadesV2;
  readonly fotos: EntidadesV2;
  readonly foto: FotoDoProduto;
  readonly estoque: EstoqueDoCatalogoV2;
  /** A conta vê custo (D-29)? Sem custo, a edição não toca no custo. */
  readonly veCusto: boolean;
}

export const textoOu = (valor: unknown, padrao: string): string =>
  typeof valor === 'string' && valor ? valor : padrao;

export const idsDasVariantes = (produtoId: string, dados: Dados): string[] => {
  const variantes = Array.isArray(dados['variantes']) ? (dados['variantes'] as { id?: unknown }[]) : [];
  const ids = variantes.map((v) => v.id).filter((id): id is string => typeof id === 'string');
  return ids.length > 0 ? ids : [produtoId];
};

type PorVariante = Readonly<Record<string, { readonly custoCentavos?: unknown; readonly historico?: unknown }>>;
export const custosPorVariante = (custos: Dados | null | undefined): PorVariante =>
  (custos?.['porVariante'] ?? {}) as PorVariante;

const REATIVAR = { excluido: false, excluidoEm: null, excluidoPorUid: null } as const;

const inexistente = (deps: DependenciasDosProdutos, id: string) =>
  falha(erroApp(DOCUMENTO_INEXISTENTE, { detalhes: { ...deps.produtos.alvo(id) } }));

function contar(
  deps: DependenciasDosProdutos,
  escritas: Escritas,
  recurso: 'produtos' | 'fotos',
  quantidade: number,
  operacao: string,
  extras?: Readonly<Record<string, number>>,
) {
  deps.contadorDeUso.contar(escritas, {
    recurso,
    quantidade,
    ...(extras ? { extras } : {}),
    em: deps.relogio.agora(),
    operacao,
  });
}

const custoComHistorico = (
  deps: DependenciasDosProdutos,
  custoCentavos: number,
  historico: readonly unknown[] = [],
) => ({
  custoCentavos,
  historico: [...historico, { desde: deps.relogio.agora(), custoCentavos }],
});

/** Os campos do produto que o formulário edita. */
const camposDoFormulario = (p: DadosDoProduto): Record<string, unknown> => ({
  nome: p.nome,
  nomeBusca: nomeDeBusca(p.nome),
  precoCentavos: p.precoCentavos,
  categoriaId: p.categoriaId || null,
  colecaoId: p.colecaoId || null,
});

/** O acerto do estoque do formulário, preparado antes do lote (lê o depósito padrão). */
async function acertoPara(deps: DependenciasDosProdutos, delta: number): Promise<Result<AcertoDoCatalogo | null>> {
  if (!Number.isInteger(delta)) return falha(erroApp(ESTOQUE_INVALIDO, { detalhes: { delta } }));
  return delta === 0 ? sucesso(null) : deps.estoque.prepararAcerto();
}

const medirSeHouver = (deps: DependenciasDosProdutos, foto: string): Result<MedidasDaFoto | null> =>
  foto ? deps.foto.medir(foto) : sucesso(null);

export async function criarProduto(
  deps: DependenciasDosProdutos,
  p: DadosDoProduto,
): Promise<Result<{ readonly id: string }>> {
  const foto = p.fotoUrl || '';
  const medida = medirSeHouver(deps, foto);
  if (!medida.ok) return medida;
  const medidas = medida.valor;
  for (const recurso of medidas ? (['produtos', 'fotos'] as const) : (['produtos'] as const)) {
    const limite = await deps.limites.conferir(recurso);
    if (!limite.ok) return limite;
  }
  const estoqueInicial = p.estoqueInicial ?? 0;
  const acerto = await acertoPara(deps, estoqueInicial);
  if (!acerto.ok) return acerto;
  const id = deps.geradorDeId.novoId();
  let depoisDeGravar: (() => void) | undefined;
  const r = await gravarNoLote(deps.unidadeDeTrabalho, (lote) => {
    const produto = deps.produtos.criar(
      lote,
      {
        ...camposDoFormulario(p),
        tipo: 'simples',
        controlaEstoque: true,
        disponivelEm: null,
        canais: ['pdv'],
        opcoes: [],
        variantes: [
          {
            id,
            atributos: {},
            sku: null,
            codigoBarras: null,
            precoCentavos: null,
            unidade: 'un',
            casasDecimais: 0,
            controlaLote: false,
            ativo: true,
          },
        ],
        componentes: [],
        ativo: p.ativo !== false,
        miniatura: foto ? deps.foto.miniatura(foto, p.miniatura) : null,
        temFoto: Boolean(foto),
      },
      { acao: 'criar', resumo: `Produto "${p.nome}" criado` },
      id,
    );
    const custo = p.custoCentavos ?? centavos(0);
    const porVariante = { [id]: custoComHistorico(deps, custo) };
    deps.custos.criar(lote, { porVariante }, { acao: 'criar', resumo: '' }, id);
    if (medidas) {
      const gravada = deps.fotos.criar(lote, { dataUrl: foto, ...medidas }, { acao: 'criar', resumo: '' }, id);
      contar(deps, lote, 'fotos', 1, gravada.auditoriaId, { produtos: 1 });
    } else {
      contar(deps, lote, 'produtos', 1, produto.auditoriaId);
    }
    const motivo = 'Estoque inicial';
    depoisDeGravar = acerto.valor?.(lote, { produtoId: id, varianteId: id, delta: estoqueInicial, motivo });
  });
  if (!r.ok) return r;
  depoisDeGravar?.();
  return sucesso({ id });
}

interface AnterioresDaEdicao {
  readonly produto: Dados;
  readonly custos: Dados | null;
  readonly foto: Dados | null;
}

/**
 * Edição: o produto (versão nova), o custo (só se mudou, acrescentando ao histórico) e a foto (só se mudou). O estoque
 * não é alterado aqui (F7-T08, A4): ajustes absolutos ficam no fluxo próprio de estoque ("Definir estoque"). Com a
 * foto trocada, a edição roda em transação: o documento da foto não fica no cache e a versão dele vem do servidor.
 * `anterior` é o produto como o formulário o abriu (F11-T07.c, AF-10): a foto mudou se o formulário a mudou (e não se
 * difere da miniatura de agora), e o produto que outro aparelho gravou depois disso recusa a edição.
 */
export async function editarProduto(
  deps: DependenciasDosProdutos,
  id: string,
  p: DadosDoProduto,
  anterior: Pick<Produto, 'versao' | 'fotoUrl'> | null = null,
): Promise<Result<void>> {
  const doCache = await deps.produtos.lerDoCache(id);
  if (!doCache) return inexistente(deps, id);
  const versaoAberta = anterior?.versao ?? null;
  const desatualizado = (atual: Dados): Result<void> | null =>
    versaoAberta !== null && atual['versao'] !== versaoAberta
      ? falha(
          erroApp('concorrencia.conflito', {
            detalhes: {
              ...deps.produtos.alvo(id),
              versaoEsperada: versaoAberta,
              versaoAtual: atual['versao'] ?? null,
            },
          }),
        )
      : null;
  const conflitoNoCache = desatualizado(doCache);
  if (conflitoNoCache) return conflitoNoCache;
  const foto = p.fotoUrl || '';
  const fotoNoFormulario = anterior ? (anterior.fotoUrl ?? '') : textoOu(doCache['miniatura'], '');
  const fotoMudou = foto !== fotoNoFormulario;
  const medida = fotoMudou ? medirSeHouver(deps, foto) : sucesso(null);
  if (!medida.ok) return medida;
  const medidas = medida.valor;

  const montar = (escritas: Escritas, ant: AnterioresDaEdicao) => {
    const campos = camposDoFormulario(p);
    if (p.ativo !== undefined) campos['ativo'] = p.ativo !== false;
    if (fotoMudou) {
      campos['miniatura'] = foto ? deps.foto.miniatura(foto, p.miniatura) : null;
      campos['temFoto'] = Boolean(foto);
    }
    const mudouPreco = campos['precoCentavos'] !== ant.produto['precoCentavos'];
    deps.produtos.editar(escritas, id, ant.produto, campos, { acao: mudouPreco ? 'mudarPreco' : 'editar' });
    if (deps.veCusto) editarCusto(deps, escritas, id, p, ant);
    if (fotoMudou) trocarFoto(deps, escritas, id, foto, medidas, ant.foto);
  };

  if (!fotoMudou) {
    const custosDoCache = deps.veCusto ? await deps.custos.lerDoCache(id) : null;
    return gravarNoLote(deps.unidadeDeTrabalho, (lote) =>
      montar(lote, { produto: doCache, custos: custosDoCache, foto: null }),
    );
  }
  return deps.unidadeDeTrabalho.emTransacao(async (t) => {
    const produto = await t.ler(deps.produtos.alvo(id));
    if (!produto) return inexistente(deps, id);
    const conflitoNoServidor = desatualizado(produto);
    if (conflitoNoServidor) return conflitoNoServidor;
    const fotoAnterior = await t.ler(deps.fotos.alvo(id));
    if (medidas && (!fotoAnterior || fotoAnterior['excluido'] === true)) {
      const limite = await deps.limites.conferir('fotos');
      if (!limite.ok) return limite;
    }
    const custos = deps.veCusto ? await t.ler(deps.custos.alvo(id)) : null;
    montar(t, { produto, custos, foto: fotoAnterior });
    return sucesso(undefined);
  });
}

/** O custo da 1ª variante: criado se faltar; acrescentado ao histórico só se mudou. */
function editarCusto(
  deps: DependenciasDosProdutos,
  escritas: Escritas,
  id: string,
  p: DadosDoProduto,
  ant: AnterioresDaEdicao,
) {
  const varianteId = idsDasVariantes(id, ant.produto)[0] ?? id;
  const custo = p.custoCentavos ?? centavos(0);
  const atual = custosPorVariante(ant.custos)[varianteId];
  if (!ant.custos) {
    const porVariante = { [varianteId]: custoComHistorico(deps, custo) };
    deps.custos.criar(escritas, { porVariante }, { acao: 'criar' }, id);
  } else if (atual?.custoCentavos !== custo) {
    const historico = Array.isArray(atual?.historico) ? (atual.historico as unknown[]) : [];
    const porVariante = { ...custosPorVariante(ant.custos), [varianteId]: custoComHistorico(deps, custo, historico) };
    deps.custos.editar(escritas, id, ant.custos, { porVariante }, { acao: 'editar' });
  }
}

/** A foto nova (criada, trocada ou restaurada, contando o uso quando volta) ou removida (devolvendo o uso). */
function trocarFoto(
  deps: DependenciasDosProdutos,
  escritas: Escritas,
  id: string,
  foto: string,
  medidas: MedidasDaFoto | null,
  anterior: Dados | null,
) {
  const ativa = anterior !== null && anterior['excluido'] !== true;
  if (medidas) {
    const dados = { dataUrl: foto, ...medidas };
    const gravada = !anterior
      ? deps.fotos.criar(escritas, dados, { acao: 'criar', resumo: '' }, id)
      : deps.fotos.editar(escritas, id, anterior, ativa ? dados : { ...dados, ...REATIVAR }, {
          acao: ativa ? 'trocar' : 'restaurar',
        });
    if (!ativa) contar(deps, escritas, 'fotos', 1, gravada.auditoriaId);
  } else if (anterior && ativa) {
    contar(deps, escritas, 'fotos', -1, deps.fotos.excluir(escritas, id, anterior, { acao: 'excluir' }).auditoriaId);
  }
}

/** Oculta ou ativa o produto na venda (sem mexer no uso do plano). */
export async function alternarAtivoDoProduto(
  deps: DependenciasDosProdutos,
  id: string,
  ativoAtual: unknown,
): Promise<Result<void>> {
  const anterior = await deps.produtos.lerDoCache(id);
  if (!anterior) return inexistente(deps, id);
  return gravarNoLote(deps.unidadeDeTrabalho, (lote) => {
    deps.produtos.editar(lote, id, anterior, { ativo: !ativoAtual }, { acao: ativoAtual ? 'ocultar' : 'ativar' });
  });
}

/** Exclusão lógica do produto, da foto (decisão 2b) e do uso no mesmo lote ou transação. */
export async function excluirProduto(deps: DependenciasDosProdutos, id: string): Promise<Result<void>> {
  const cache = await deps.produtos.lerDoCache(id);
  if (cache?.['excluido'] === true) return sucesso(undefined);
  if (cache && cache['temFoto'] !== true) {
    return gravarNoLote(deps.unidadeDeTrabalho, (lote) => {
      const gravacao = deps.produtos.excluir(lote, id, cache, { acao: 'excluir' });
      contar(deps, lote, 'produtos', -1, gravacao.auditoriaId);
    });
  }
  return deps.unidadeDeTrabalho.emTransacao(async (t) => {
    const produtoAtual = await t.ler(deps.produtos.alvo(id));
    if (!produtoAtual || produtoAtual['excluido'] === true) return sucesso(undefined);
    const prodGrav = deps.produtos.excluir(t, id, produtoAtual, { acao: 'excluir' });
    const fotoAtual = await t.ler(deps.fotos.alvo(id));
    if (fotoAtual && fotoAtual['excluido'] !== true) {
      const fotoGrav = deps.fotos.excluir(t, id, fotoAtual, { acao: 'excluir' });
      contar(deps, t, 'fotos', -1, fotoGrav.auditoriaId, { produtos: -1 });
    } else {
      contar(deps, t, 'produtos', -1, prodGrav.auditoriaId);
    }
    return sucesso(undefined);
  });
}

/** Desfaz a exclusão do produto e da foto (decisão 2b): confere os limites e soma o uso (+1). */
export async function restaurarProduto(deps: DependenciasDosProdutos, id: string): Promise<Result<void>> {
  const anterior = await deps.produtos.lerDoCache(id);
  if (!anterior) return inexistente(deps, id);
  if (anterior['excluido'] !== true) return sucesso(undefined);
  const limite = await deps.limites.conferir('produtos');
  if (!limite.ok) return limite;
  if (anterior['temFoto'] !== true) {
    return gravarNoLote(deps.unidadeDeTrabalho, (lote) => {
      const gravacao = deps.produtos.editar(lote, id, anterior, REATIVAR, { acao: 'restaurar' });
      contar(deps, lote, 'produtos', 1, gravacao.auditoriaId);
    });
  }
  return deps.unidadeDeTrabalho.emTransacao(async (t) => {
    const produtoAtual = await t.ler(deps.produtos.alvo(id));
    if (!produtoAtual) return inexistente(deps, id);
    if (produtoAtual['excluido'] !== true) return sucesso(undefined);
    const fotoAtual = await t.ler(deps.fotos.alvo(id));
    const fotoQueVolta = fotoAtual?.['excluido'] === true ? fotoAtual : null;
    if (fotoQueVolta) {
      const limiteFoto = await deps.limites.conferir('fotos');
      if (!limiteFoto.ok) return limiteFoto;
    }
    const prodGrav = deps.produtos.editar(t, id, produtoAtual, REATIVAR, { acao: 'restaurar' });
    if (fotoQueVolta) {
      const fotoGrav = deps.fotos.editar(t, id, fotoQueVolta, REATIVAR, { acao: 'restaurar' });
      contar(deps, t, 'fotos', 1, fotoGrav.auditoriaId, { produtos: 1 });
    } else {
      contar(deps, t, 'produtos', 1, prodGrav.auditoriaId);
    }
    return sucesso(undefined);
  });
}
