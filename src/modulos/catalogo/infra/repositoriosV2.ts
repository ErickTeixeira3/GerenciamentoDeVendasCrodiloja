// Repositório v2 do catálogo (F6-T02.c, F13-T01; D-21, D-29, D-51, D-74, D-75, D-84): `Categorias` e `Colecoes`,
// `Produtos` (versionada, com a variante única do produto simples, preço em centavos, sem custo e sem estoque),
// `ProdutosCustos` (o histórico só acrescenta) e `FotosProdutos` (a miniatura fica no produto). A sessão recebe os
// produtos como entidades, com o custo juntado; o estoque é uma coleção da sessão do próprio módulo de estoque, que
// está acima (D-73; a infra não importa outro módulo, D-72), e as telas o juntam (`ui/produtos/produtoDaTela.ts`).
// O formulário grava `DadosDoProduto`, com o dinheiro em centavos (F13-T02). Desde a F14-T06 (AF-32, D-101), a sessão
// recebe só os produtos disponíveis na loja dela (`disponivelEm`, `null` = todas as lojas).
import type { Dados, Escritas } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { centavos } from '@plataforma/dominio/dinheiro';
import { erroApp, falha, sucesso, type Result } from '@plataforma/dominio/erros';
import { nomeDeBusca } from '@plataforma/dominio/texto';
import { ouvirComEstado, type DocumentoLido, type EstadoDaLeitura } from '@plataforma/infra/leitura';
import { gravarEConfirmar } from '@plataforma/infra/repositorioBaseV2';
import {
  criarRepositorioDeTelaV2,
  DOCUMENTO_INEXISTENTE,
  type ContextoDoRepositorioV2,
} from '@plataforma/infra/repositorioDeTelaV2';
import { CATEGORIAS, COLECOES, CUSTOS_DOS_PRODUTOS, FOTOS_DOS_PRODUTOS, PRODUTOS } from '../colecoes';
import { disponivelNaLoja, lojasDoProduto } from '../dominio/disponibilidade';
import type { DadosDoProduto, Produto } from '../dominio/entidades';
import { criarRepositorioDeClassificacaoV2 } from './classificacaoV2';
import { medirFotoV2, miniaturaDaFoto, type MedidasDaFoto } from './fotoV2';
import { criarCatalogoParaAVenda } from './paraAVenda';
import {
  custosPorVariante,
  ESTOQUE_INVALIDO,
  idsDasVariantes,
  produtoDeV2,
  produtoVigenteDeV2,
  textoOu,
  type AcertoDoCatalogo,
  type OpcoesDoCatalogoV2,
} from './produtoV2';

export * from './produtoV2';

function criarRepositorioDeProdutosV2(ctx: ContextoDoRepositorioV2, opcoes: OpcoesDoCatalogoV2) {
  const base = criarRepositorioDeTelaV2(PRODUTOS, ctx, { entidade: 'Produto', versionada: true, daLoja: false });
  const custosRepo = criarRepositorioDeTelaV2(CUSTOS_DOS_PRODUTOS, ctx, {
    entidade: 'ProdutoCusto',
    versionada: false,
    daLoja: false,
  });
  const custos = custosRepo.entidades;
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
  const camposDoFormulario = (p: DadosDoProduto): Record<string, unknown> => ({
    nome: p.nome,
    nomeBusca: nomeDeBusca(p.nome),
    precoCentavos: p.precoCentavos,
    categoriaId: p.categoriaId || null,
    colecaoId: p.colecaoId || null,
  });

  /** O acerto do estoque do formulário, preparado antes do lote (lê o depósito padrão). */
  async function acertoPara(delta: number): Promise<Result<AcertoDoCatalogo | null>> {
    if (!Number.isInteger(delta)) return falha(erroApp(ESTOQUE_INVALIDO, { detalhes: { delta } }));
    return delta === 0 ? sucesso(null) : opcoes.estoque.prepararAcerto();
  }

  /**
   * Os produtos da loja (`disponivelEm`, F14-T06), excluídos inclusive, com o custo de `ProdutosCustos` juntado (D-29: só
   * para quem vê custo). Um listener por coleção (§4.4): só fica pronto quando as duas chegaram, e a falha de qualquer
   * uma é a da lista.
   */
  function ouvir(aoMudar: (estado: EstadoDaLeitura<Produto[]>) => void): () => void {
    return ouvirComEstado<Produto[]>((pronto, falhou) => {
      let produtos: readonly DocumentoLido[] | null = null;
      let custosLidos: ReadonlyMap<string, Dados> | null = veCusto ? null : new Map();
      const emitir = () => {
        if (produtos === null || custosLidos === null) return;
        const mapa = custosLidos;
        pronto(
          produtos
            .filter((d) => disponivelNaLoja(lojasDoProduto(d.dados['disponivelEm']), ctx.lojaId))
            .map((d) => produtoDeV2(d.id, d.dados, mapa.get(d.id) ?? null)),
        );
      };
      const parar = [
        base.ouvirDocumentos((docs) => {
          produtos = docs;
          emitir();
        }, falhou),
      ];
      if (veCusto) {
        parar.push(
          custosRepo.ouvirDocumentos((docs) => {
            custosLidos = new Map(docs.map((d) => [d.id, d.dados]));
            emitir();
          }, falhou),
        );
      }
      return () => parar.forEach((p) => p());
    }, aoMudar);
  }

  async function criar(p: DadosDoProduto): Promise<Result<{ readonly id: string }>> {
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
    const estoqueInicial = p.estoqueInicial ?? 0;
    const acerto = await acertoPara(estoqueInicial);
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
      const custo = p.custoCentavos ?? centavos(0);
      custos.criar(lote, { porVariante: { [id]: custoComHistorico(custo) } }, { acao: 'criar', resumo: '' }, id);
      if (medidas) {
        const gravada = fotos.criar(lote, { dataUrl: foto, ...medidas }, { acao: 'criar', resumo: '' }, id);
        contar(lote, 'fotos', 1, gravada.auditoriaId, { produtos: 1 });
      } else {
        contar(lote, 'produtos', 1, produto.auditoriaId);
      }
      acerto.valor?.(lote, { produtoId: id, varianteId: id, delta: estoqueInicial, motivo: 'Estoque inicial' });
    });
    return r.ok ? sucesso({ id }) : r;
  }

  /**
   * Edição: o produto (versão nova), o custo (só se mudou, acrescentando ao histórico) e a foto (só se mudou). O estoque
   * não é alterado aqui (F7-T08, A4): ajustes absolutos ficam no fluxo próprio de estoque ("Definir estoque"). Com a
   * foto trocada, a edição roda em transação: o documento da foto não fica no cache e a versão dele vem do servidor.
   * F11-T07.c (AF-10): `anterior` é o produto como o formulário o abriu (a entidade, F13-T02). A foto mudou se o
   * formulário a mudou (e não se difere da miniatura de agora), e o produto que outro aparelho gravou depois disso
   * recusa a edição (`concorrencia.conflito`, §4.4).
   */
  async function atualizar(
    id: string,
    p: DadosDoProduto,
    anterior: Pick<Produto, 'versao' | 'fotoUrl'> | null = null,
  ): Promise<Result<void>> {
    const doCache = await base.lerDoCache(id);
    if (!doCache) return falha(erroApp(DOCUMENTO_INEXISTENTE, { detalhes: { colecao: PRODUTOS, id } }));
    const versaoAberta = anterior?.versao ?? null;
    const desatualizado = (atual: Dados): Result<void> | null =>
      versaoAberta !== null && atual['versao'] !== versaoAberta
        ? falha(
            erroApp('concorrencia.conflito', {
              detalhes: { colecao: PRODUTOS, id, versaoEsperada: versaoAberta, versaoAtual: atual['versao'] ?? null },
            }),
          )
        : null;
    const conflitoNoCache = desatualizado(doCache);
    if (conflitoNoCache) return conflitoNoCache;
    const foto = p.fotoUrl || '';
    const fotoNoFormulario = anterior ? (anterior.fotoUrl ?? '') : textoOu(doCache['miniatura'], '');
    const fotoMudou = foto !== fotoNoFormulario;
    let medidas: MedidasDaFoto | null = null;
    if (fotoMudou && foto) {
      const m = medirFotoV2(foto);
      if (!m.ok) return m;
      medidas = m.valor;
    }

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
        const custo = p.custoCentavos ?? centavos(0);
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
      const conflitoNoServidor = desatualizado(produto);
      if (conflitoNoServidor) return conflitoNoServidor;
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
    ouvir,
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
    /**
     * A foto inteira, lida sob demanda (D-21): o data URL, ou `null` sem foto. A leitura que falha rejeita com o motivo
     * (F14-T05, AF-51); antes, virava "sem foto".
     */
    lerFoto(id: string): Promise<string | null> {
      return new Promise((resolver, rejeitar) => {
        let parar: (() => void) | null = null;
        let lida = false;
        const terminar = (fim: () => void) => {
          if (lida) return;
          lida = true;
          fim();
          queueMicrotask(() => parar?.());
        };
        parar = ctx.leitor.ouvirDocumento(
          fotos.alvo(id),
          (dados) =>
            terminar(() =>
              resolver(dados && dados['excluido'] !== true ? textoOu(dados['dataUrl'], '') || null : null),
            ),
          (erro) => terminar(() => rejeitar(erro)),
        );
      });
    },
    lerVigenteEm: async (id: string, em: Date) => {
      const dados = await ctx.leitor.lerVersaoVigente({ colecao: PRODUTOS, id }, em);
      return dados ? produtoVigenteDeV2(id, dados) : null;
    },
  };
}

export function criarRepositoriosDoCatalogoV2(ctx: ContextoDoRepositorioV2, opcoes: OpcoesDoCatalogoV2) {
  return {
    categorias: criarRepositorioDeClassificacaoV2(CATEGORIAS, 'Categoria', 'Categoria', ctx),
    colecoes: criarRepositorioDeClassificacaoV2(COLECOES, 'Colecao', 'Coleção', ctx),
    produtos: criarRepositorioDeProdutosV2(ctx, opcoes),
    /** O que a venda lê do catálogo (F14-T07.a, D-104), ligado pelo `app/`. */
    paraAVenda: criarCatalogoParaAVenda(ctx.leitor, opcoes.veCusto ?? true),
  };
}
