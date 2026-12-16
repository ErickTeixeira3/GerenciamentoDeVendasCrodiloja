// Repositório v2 do catálogo (F6-T02.c; D-21, D-29, D-51, D-74, D-75, D-84): `Categorias` e `Colecoes`, `Produtos`
// (versionada, com a variante única do produto simples, preço em centavos, sem custo e sem estoque), `ProdutosCustos`
// (o histórico só acrescenta) e `FotosProdutos` (a miniatura fica no produto). A tela recebe o formato de hoje: o
// produto com `preco` e `precoCusto` em reais, `fotoUrl` (a miniatura), `estoque` e `estoquePorDeposito`. O estoque
// vem do módulo de estoque, que está acima: o `app/` passa a porta `EstoqueDoCatalogoV2` (D-73; a infra não importa
// outro módulo, D-72). Com o estoque v2, o total é a soma real dos depósitos (A2).
import type { Dados, Escritas } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { centavosDeReais } from '@plataforma/dominio/dinheiro';
import { erroApp, falha, sucesso, type Result } from '@plataforma/dominio/erros';
import { nomeDeBusca } from '@plataforma/dominio/texto';
import { ouvirComEstado, type AoFalhar, type DocumentoLido, type EstadoDaLeitura } from '@plataforma/infra/leitura';
import { gravarEConfirmar } from '@plataforma/infra/repositorioBaseV2';
import {
  criarRepositorioDeTelaV2,
  DOCUMENTO_INEXISTENTE,
  type ContextoDoRepositorioV2,
} from '@plataforma/infra/repositorioDeTelaV2';
import type { AoMudarTelaV1 } from '@plataforma/infra/telaV1';
import { compararNomeV1, listaComExcluidosV1 } from '@plataforma/infra/v1';
import { CATEGORIAS, COLECOES, CUSTOS_DOS_PRODUTOS, FOTOS_DOS_PRODUTOS, PRODUTOS } from '../colecoes';
import type { ClassificacaoDoCatalogo, Produto } from '../dominio/entidades';
import { medirFotoV2, miniaturaDaFoto, type MedidasDaFoto } from './fotoV2';
import { classificacaoDeV1, classificacaoParaTelaV1 } from './mapperV1';
import {
  custosPorVariante,
  ESTOQUE_INVALIDO,
  idsDasVariantes,
  produtoDeV2,
  produtoParaTelaV2,
  textoOu,
  type AcertoDoCatalogo,
  type OpcoesDoCatalogoV2,
  type ProdutoDoFormularioV2,
  type SaldosDoCatalogo,
} from './produtoV2';
import type { ProdutoDaTelaV1 } from './produtoV2';

export * from './produtoV2';

function criarRepositorioDeClassificacaoV2(
  colecao: string,
  entidade: 'Categoria' | 'Colecao',
  rotulo: string,
  ctx: ContextoDoRepositorioV2,
) {
  const base = criarRepositorioDeTelaV2(colecao, ctx, { entidade, versionada: false, daLoja: false });
  return {
    ouvirParaTelaV1: (aoMudar: AoMudarTelaV1, aoFalhar: AoFalhar) =>
      base.ouvirDocumentos(
        (docs) =>
          aoMudar(listaComExcluidosV1(docs.map((d) => classificacaoParaTelaV1(d.id, d.dados)).sort(compararNomeV1))),
        aoFalhar,
      ),
    ouvir: (aoMudar: (estado: EstadoDaLeitura<ClassificacaoDoCatalogo[]>) => void) =>
      ouvirComEstado<ClassificacaoDoCatalogo[]>(
        (pronto, falhou) =>
          base.ouvirDocumentos((docs) => pronto(docs.map((d) => classificacaoDeV1(d.id, d.dados))), falhou),
        aoMudar,
      ),
    criar: (nome: string) =>
      base.criar({ nome, nomeBusca: nomeDeBusca(nome) }, { acao: 'criar', resumo: `${rotulo} "${nome}" criada` }),
    /** O nome antigo vem do documento anterior, na auditoria; o parâmetro do v1 fica só pela assinatura. */
    renomear: (id: string, nome: string, _nomeAntigo: string | null = null) =>
      base.atualizar(id, { nome, nomeBusca: nomeDeBusca(nome) }, { acao: 'renomear' }),
    excluir: (id: string) => base.excluir(id, { acao: 'excluir' }),
  };
}

function criarRepositorioDeProdutosV2(ctx: ContextoDoRepositorioV2, opcoes: OpcoesDoCatalogoV2) {
  const base = criarRepositorioDeTelaV2(PRODUTOS, ctx, { entidade: 'Produto', versionada: true, daLoja: false });
  const custos = criarRepositorioDeTelaV2(CUSTOS_DOS_PRODUTOS, ctx, {
    entidade: 'ProdutoCusto',
    versionada: false,
    daLoja: false,
  }).entidades;
  const fotos = criarRepositorioDeTelaV2(FOTOS_DOS_PRODUTOS, ctx, {
    entidade: 'FotoProduto',
    versionada: false,
    daLoja: false,
  }).entidades;
  const veCusto = opcoes.veCusto ?? true;
  const contar = (
    escritas: Escritas,
    recurso: 'produtos' | 'fotos',
    quantidade: number,
    operacao: string,
    extras?: Readonly<Record<string, number>>,
  ) =>
    ctx.contadorDeUso.contar(escritas, {
      recurso,
      quantidade,
      ...(extras ? { extras } : {}),
      em: ctx.relogio.agora(),
      operacao,
    });
  const custoComHistorico = (custoCentavos: number, historico: readonly unknown[] = []) => ({
    custoCentavos,
    historico: [...historico, { desde: ctx.relogio.agora(), custoCentavos }],
  });

  /** Os campos do produto que o formulário edita. */
  const camposDoFormulario = (p: ProdutoDaTelaV1): Record<string, unknown> => ({
    nome: p.nome,
    nomeBusca: nomeDeBusca(p.nome),
    precoCentavos: centavosDeReais(Number(p.preco) || 0),
    categoriaId: p.categoriaId || null,
    colecaoId: p.colecaoId || null,
  });

  /** O acerto do estoque do formulário, preparado antes do lote (lê o depósito padrão). */
  async function acertoPara(delta: number): Promise<Result<AcertoDoCatalogo | null>> {
    if (!Number.isInteger(delta)) return falha(erroApp(ESTOQUE_INVALIDO, { detalhes: { delta } }));
    return delta === 0 ? sucesso(null) : opcoes.estoque.prepararAcerto();
  }

  function ouvirParaTelaV1(aoMudar: AoMudarTelaV1, aoFalhar: AoFalhar): () => void {
    let produtos: readonly DocumentoLido[] | null = null;
    let custosLidos: ReadonlyMap<string, Dados> | null = veCusto ? null : new Map();
    let saldos: SaldosDoCatalogo | null = null;
    const emitir = () => {
      if (produtos === null || custosLidos === null || saldos === null) return;
      const [mapa, porDeposito] = [custosLidos, saldos];
      aoMudar(
        listaComExcluidosV1(
          produtos
            .map((d) => produtoParaTelaV2(d.id, d.dados, mapa.get(d.id) ?? null, porDeposito))
            .sort(compararNomeV1),
        ),
      );
    };
    const parar = [
      base.ouvirDocumentos((docs) => {
        produtos = docs;
        emitir();
      }, aoFalhar),
      opcoes.estoque.ouvirSaldos((s) => {
        saldos = s;
        emitir();
      }, aoFalhar),
    ];
    if (veCusto) {
      parar.push(
        ctx.leitor.ouvirColecao(
          CUSTOS_DOS_PRODUTOS,
          null,
          (docs) => {
            custosLidos = new Map(docs.map((d) => [d.id, d.dados]));
            emitir();
          },
          aoFalhar,
        ),
      );
    }
    return () => parar.forEach((p) => p());
  }

  async function criar(p: ProdutoDoFormularioV2): Promise<Result<{ readonly id: string }>> {
    const foto = p.fotoUrl || '';
    let medidas: MedidasDaFoto | null = null;
    if (foto) {
      const m = medirFotoV2(foto);
      if (!m.ok) return m;
      medidas = m.valor;
    }
    for (const recurso of medidas ? (['produtos', 'fotos'] as const) : (['produtos'] as const)) {
      const limite = await ctx.limites.conferir(recurso);
      if (!limite.ok) return limite;
    }
    const acerto = await acertoPara(Number(p.estoque || 0));
    if (!acerto.ok) return acerto;
    const id = ctx.geradorDeId.novoId();
    const r = await gravarEConfirmar(ctx.unidadeDeTrabalho, (lote) => {
      const produto = base.entidades.criar(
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
          miniatura: foto ? miniaturaDaFoto(foto, p.miniatura) : null,
          temFoto: Boolean(foto),
        },
        { acao: 'criar', resumo: `Produto "${p.nome}" criado` },
        id,
      );
      const custo = centavosDeReais(Number(p.precoCusto) || 0);
      custos.criar(lote, { porVariante: { [id]: custoComHistorico(custo) } }, { acao: 'criar', resumo: '' }, id);
      if (medidas) {
        const gravada = fotos.criar(lote, { dataUrl: foto, ...medidas }, { acao: 'criar', resumo: '' }, id);
        contar(lote, 'fotos', 1, gravada.auditoriaId, { produtos: 1 });
      } else {
        contar(lote, 'produtos', 1, produto.auditoriaId);
      }
      acerto.valor?.(lote, { produtoId: id, varianteId: id, delta: Number(p.estoque || 0), motivo: 'Estoque inicial' });
    });
    return r.ok ? sucesso({ id }) : r;
  }

  /**
   * Edição: o produto (versão nova), o custo (só se mudou, acrescentando ao histórico), a foto (só se mudou) e o
   * acerto do estoque (a diferença entre o número do formulário e o total que a tela mostrava em `anterior`).
   * Com a foto trocada, a edição roda em transação: o documento da foto não fica no cache e a versão dele vem do
   * servidor.
   */
  async function atualizar(
    id: string,
    p: ProdutoDoFormularioV2,
    anterior: Readonly<Record<string, unknown>> | null = null,
  ): Promise<Result<void>> {
    const doCache = await base.lerDoCache(id);
    if (!doCache) return falha(erroApp(DOCUMENTO_INEXISTENTE, { detalhes: { colecao: PRODUTOS, id } }));
    const foto = p.fotoUrl || '';
    const fotoMudou = foto !== textoOu(doCache['miniatura'], '');
    let medidas: MedidasDaFoto | null = null;
    if (fotoMudou && foto) {
      const m = medirFotoV2(foto);
      if (!m.ok) return m;
      medidas = m.valor;
    }
    const delta =
      anterior && p.estoque !== undefined ? (Number(p.estoque) || 0) - (Number(anterior['estoque']) || 0) : 0;
    const acerto = await acertoPara(delta);
    if (!acerto.ok) return acerto;

    const montar = (escritas: Escritas, ant: { produto: Dados; custos: Dados | null; foto: Dados | null }) => {
      const campos = camposDoFormulario(p);
      if (p.ativo !== undefined) campos['ativo'] = p.ativo !== false;
      if (fotoMudou) {
        campos['miniatura'] = foto ? miniaturaDaFoto(foto, p.miniatura) : null;
        campos['temFoto'] = Boolean(foto);
      }
      const mudouPreco = campos['precoCentavos'] !== ant.produto['precoCentavos'];
      base.entidades.editar(escritas, id, ant.produto, campos, { acao: mudouPreco ? 'mudarPreco' : 'editar' });
      const varianteId = idsDasVariantes(id, ant.produto)[0] ?? id;
      if (veCusto) {
        const custo = centavosDeReais(Number(p.precoCusto) || 0);
        const atual = custosPorVariante(ant.custos)[varianteId];
        if (!ant.custos) {
          custos.criar(escritas, { porVariante: { [varianteId]: custoComHistorico(custo) } }, { acao: 'criar' }, id);
        } else if (atual?.custoCentavos !== custo) {
          const historico = Array.isArray(atual?.historico) ? (atual.historico as unknown[]) : [];
          const porVariante = { ...custosPorVariante(ant.custos), [varianteId]: custoComHistorico(custo, historico) };
          custos.editar(escritas, id, ant.custos, { porVariante }, { acao: 'editar' });
        }
      }
      if (fotoMudou) {
        const ativa = ant.foto !== null && ant.foto['excluido'] !== true;
        if (medidas) {
          const dados = { dataUrl: foto, ...medidas };
          const gravada = !ant.foto
            ? fotos.criar(escritas, dados, { acao: 'criar', resumo: '' }, id)
            : fotos.editar(
                escritas,
                id,
                ant.foto,
                ativa ? dados : { ...dados, excluido: false, excluidoEm: null, excluidoPorUid: null },
                { acao: ativa ? 'trocar' : 'restaurar' },
              );
          if (!ativa) contar(escritas, 'fotos', 1, gravada.auditoriaId);
        } else if (ant.foto && ativa) {
          contar(escritas, 'fotos', -1, fotos.excluir(escritas, id, ant.foto, { acao: 'excluir' }).auditoriaId);
        }
      }
      acerto.valor?.(escritas, { produtoId: id, varianteId, delta, motivo: 'Formulário do produto' });
    };

    if (!fotoMudou) {
      const custosDoCache = veCusto ? await custos.lerDoCache(id) : null;
      return gravarEConfirmar(ctx.unidadeDeTrabalho, (lote) =>
        montar(lote, { produto: doCache, custos: custosDoCache, foto: null }),
      );
    }
    return ctx.unidadeDeTrabalho.emTransacao(async (t) => {
      const produto = await t.ler(base.alvo(id));
      if (!produto) return falha(erroApp(DOCUMENTO_INEXISTENTE, { detalhes: { colecao: PRODUTOS, id } }));
      const fotoAnterior = await t.ler(fotos.alvo(id));
      if (medidas && (!fotoAnterior || fotoAnterior['excluido'] === true)) {
        const limite = await ctx.limites.conferir('fotos');
        if (!limite.ok) return limite;
      }
      montar(t, { produto, custos: veCusto ? await t.ler(custos.alvo(id)) : null, foto: fotoAnterior });
      return sucesso(undefined);
    });
  }

  return {
    ouvirParaTelaV1,
    ouvir: (aoMudar: (estado: EstadoDaLeitura<Produto[]>) => void) =>
      ouvirComEstado<Produto[]>(
        (pronto, falhou) => base.ouvirDocumentos((docs) => pronto(docs.map((d) => produtoDeV2(d.id, d.dados))), falhou),
        aoMudar,
      ),
    criar,
    atualizar,
    alternarAtivo: (id: string, ativoAtual: unknown) =>
      base.atualizar(id, { ativo: !ativoAtual }, { acao: ativoAtual ? 'ocultar' : 'ativar' }),
    /** Exclusão lógica do produto, da foto (decisão 2b) e do uso no mesmo lote/transação. */
    async excluir(id: string): Promise<Result<void>> {
      const cache = await base.lerDoCache(id);
      if (cache?.['excluido'] === true) return sucesso(undefined);
      if (cache && cache['temFoto'] !== true) {
        return base.excluir(id, { acao: 'excluir' }, (lote, gravacao) =>
          contar(lote, 'produtos', -1, gravacao.auditoriaId),
        );
      }
      return ctx.unidadeDeTrabalho.emTransacao(async (t) => {
        const produtoAtual = await t.ler(base.alvo(id));
        if (!produtoAtual || produtoAtual['excluido'] === true) return sucesso(undefined);
        const prodGrav = base.entidades.excluir(t, id, produtoAtual, { acao: 'excluir' });
        const fotoAtual = await t.ler(fotos.alvo(id));
        if (fotoAtual && fotoAtual['excluido'] !== true) {
          const fotoGrav = fotos.excluir(t, id, fotoAtual, { acao: 'excluir' });
          contar(t, 'fotos', -1, fotoGrav.auditoriaId, { produtos: -1 });
        } else {
          contar(t, 'produtos', -1, prodGrav.auditoriaId);
        }
        return sucesso(undefined);
      });
    },
    /** Desfaz a exclusão do produto e da foto (decisão 2b): confere os limites e soma o uso (+1). */
    async restaurar(id: string): Promise<Result<void>> {
      const anterior = await base.lerDoCache(id);
      if (!anterior) return falha(erroApp(DOCUMENTO_INEXISTENTE, { detalhes: { colecao: PRODUTOS, id } }));
      if (anterior['excluido'] !== true) return sucesso(undefined);
      const limite = await ctx.limites.conferir('produtos');
      if (!limite.ok) return limite;
      if (anterior['temFoto'] !== true) {
        return base.restaurar(id, { acao: 'restaurar' }, (lote, gravacao) =>
          contar(lote, 'produtos', 1, gravacao.auditoriaId),
        );
      }
      return ctx.unidadeDeTrabalho.emTransacao(async (t) => {
        const produtoAtual = await t.ler(base.alvo(id));
        if (!produtoAtual) return falha(erroApp(DOCUMENTO_INEXISTENTE, { detalhes: { colecao: PRODUTOS, id } }));
        if (produtoAtual['excluido'] !== true) return sucesso(undefined);
        const fotoAtual = await t.ler(fotos.alvo(id));
        if (fotoAtual && fotoAtual['excluido'] === true) {
          const limiteFoto = await ctx.limites.conferir('fotos');
          if (!limiteFoto.ok) return limiteFoto;
        }
        const reativar = { excluido: false, excluidoEm: null, excluidoPorUid: null };
        const prodGrav = base.entidades.editar(t, id, produtoAtual, reativar, { acao: 'restaurar' });
        if (fotoAtual && fotoAtual['excluido'] === true) {
          const fotoGrav = fotos.editar(t, id, fotoAtual, reativar, { acao: 'restaurar' });
          contar(t, 'fotos', 1, fotoGrav.auditoriaId, { produtos: 1 });
        } else {
          contar(t, 'produtos', 1, prodGrav.auditoriaId);
        }
        return sucesso(undefined);
      });
    },
    /** A foto inteira, lida sob demanda (D-21): o data URL, ou `null` sem foto. */
    lerFoto(id: string): Promise<string | null> {
      return new Promise((resolver) => {
        let parar: (() => void) | null = null;
        let lida = false;
        const terminar = (valor: string | null) => {
          if (lida) return;
          lida = true;
          resolver(valor);
          queueMicrotask(() => parar?.());
        };
        parar = ctx.leitor.ouvirDocumento(
          fotos.alvo(id),
          (dados) => terminar(dados && dados['excluido'] !== true ? textoOu(dados['dataUrl'], '') || null : null),
          () => terminar(null),
        );
      });
    },
  };
}

export function criarRepositoriosDoCatalogoV2(ctx: ContextoDoRepositorioV2, opcoes: OpcoesDoCatalogoV2) {
  return {
    categorias: criarRepositorioDeClassificacaoV2(CATEGORIAS, 'Categoria', 'Categoria', ctx),
    colecoes: criarRepositorioDeClassificacaoV2(COLECOES, 'Colecao', 'Coleção', ctx),
    produtos: criarRepositorioDeProdutosV2(ctx, opcoes),
  };
}

/** O que as telas usam do catálogo. */
export type RepositoriosDoCatalogoDaTela = ReturnType<typeof criarRepositoriosDoCatalogoV2>;
