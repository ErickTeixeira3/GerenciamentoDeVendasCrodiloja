// Dados sintéticos v2 da caracterização E2E (F0-T12, atualizado para v2 na F6-T02.f). Nada aqui vem da produção:
// empresa, loja, membro titular, depósitos, saldos em `Estoques`, produtos + `ProdutosCustos`, origens, formas de
// pagamento, regra de preço, promoção, vendas + `VendasCustos` e `Resumos` são gerados no layout `empresas`, válidos
// para os esquemas v2 e para `firestore.rules`. As datas são relativas ao momento da carga.
import {
  buscaDe,
  CONTA,
  D,
  doc,
  type Documento,
  EMPRESA,
  LOJA,
  LOJA_ID,
  metaSemente,
  type Opcoes,
  PERMISSOES_TITULAR,
  type Valor,
} from './dadosBase';
import { vendasSinteticas } from './dadosVendas';

export * from './dadosBase';

/** Documentos v2 da caracterização. `agora` fixa as datas relativas. */
export function documentos(agora = new Date(), op: Opcoes = {}): Documento[] {
  const diasAtras = (n: number, hora = 15) => {
    const d = new Date(agora);
    d.setDate(d.getDate() - n);
    d.setHours(hora, 0, 0, 0);
    return d;
  };
  const criadoEm = diasAtras(200);
  const meta = metaSemente(criadoEm);
  const entidadeVersionada = (caminho: string, dados: { [campo: string]: Valor }): Documento[] => [
    doc(caminho, dados),
    doc(`${caminho}/Versoes/1`, { ...dados, vigenteDesde: criadoEm }),
  ];

  const produto = (
    p: { id: string; nome: string; preco: number; custo: number },
    extra: { categoriaId?: string | null; colecaoId?: string | null; ativo?: boolean } = {},
  ): Documento[] => {
    const dados: { [campo: string]: Valor } = {
      ...meta,
      nome: p.nome,
      nomeBusca: buscaDe(p.nome),
      tipo: 'simples',
      controlaEstoque: true,
      precoCentavos: p.preco * 100,
      categoriaId: extra.categoriaId ?? null,
      colecaoId: extra.colecaoId ?? null,
      disponivelEm: null,
      canais: ['pdv'],
      opcoes: [],
      variantes: [
        {
          id: p.id,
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
      ativo: extra.ativo ?? true,
      miniatura: null,
      temFoto: false,
    };
    return [
      ...entidadeVersionada(`${EMPRESA}/Produtos/${p.id}`, dados),
      doc(`${EMPRESA}/ProdutosCustos/${p.id}`, {
        ...meta,
        porVariante: {
          [p.id]: { custoCentavos: p.custo * 100, historico: [{ desde: criadoEm, custoCentavos: p.custo * 100 }] },
        },
      }),
    ];
  };

  const planosLimites = { lojas: null, produtos: null, depositos: null, membros: null, fotos: null, vendasMes: null };
  const lista: Documento[] = [
    ...entidadeVersionada('Planos/interno', {
      ...meta,
      nome: 'Plano Interno',
      publico: false,
      limites: planosLimites,
      recursos: {},
      testeDias: 0,
      ordem: 0,
    }),
    ...entidadeVersionada(EMPRESA, {
      ...meta,
      nome: 'Crodiloja',
      documento: null,
      situacao: 'ativa',
      assinatura: {
        planoId: 'interno',
        planoVersao: 1,
        limites: { ...planosLimites, ...op.limites },
        recursos: {},
        testeAte: null,
        desde: criadoEm,
      },
      titularUid: CONTA.uid,
      situacaoLojas: { [LOJA_ID]: 'ativa' },
      formatoDosDados: 2,
    }),
    ...entidadeVersionada(LOJA, {
      ...meta,
      nome: 'Loja Principal',
      situacao: 'ativa',
      localizacao: { pais: 'BR', moeda: 'BRL', idioma: 'pt-BR', fusoHorario: 'America/Sao_Paulo' },
      marca: { logo: null, tema: 'padrao' },
    }),
    doc(`${EMPRESA}/Membros/${CONTA.uid}`, {
      ...meta,
      uid: CONTA.uid,
      nome: CONTA.email,
      papelEmpresa: 'titular',
      lojas: {},
      permissoes: { empresa: PERMISSOES_TITULAR, lojas: {} },
      ativo: true,
    }),
    doc(`Usuarios/${CONTA.uid}`, {
      ...meta,
      nome: CONTA.email,
      ultimoContexto: { empresaId: 'crodiloja', lojaId: LOJA_ID },
      preferencias: {},
      aceites: op.semAceiteTermos
        ? []
        : [
            { documento: 'termos_uso', versao: '1.0', em: criadoEm },
            { documento: 'politica_privacidade', versao: '1.0', em: criadoEm },
          ],
    }),
    doc(`${EMPRESA}/Configuracoes/alertas`, { ...meta, validade: { ativo: false, diasAntecedencia: 30 } }),
    doc(`${EMPRESA}/Uso/atual`, {
      atualizadoEm: criadoEm,
      ultimaOperacao: 'semente',
      schemaVersao: 2,
      lojas: 1,
      produtos: op.semProdutos ? 0 : 6,
      depositos: 2,
      membros: 1,
      fotos: 0,
    }),
    doc(`${LOJA}/Configuracoes/estoque`, { ...meta, depositoPadraoId: D.depLoja }),
    doc(`${EMPRESA}/Depositos/${D.depLoja}`, {
      ...meta,
      nome: 'Loja',
      descricao: 'Estoque da loja',
      lojaIds: [LOJA_ID],
    }),
    doc(`${EMPRESA}/Depositos/${D.depFeira}`, {
      ...meta,
      nome: 'Feira',
      descricao: '',
      lojaIds: [LOJA_ID],
    }),
    doc(`${EMPRESA}/Estoques/${D.depLoja}`, {
      atualizadoEm: criadoEm,
      ultimaOperacao: 'semente',
      schemaVersao: 2,
      lojaIds: [LOJA_ID],
      porVariante: op.semProdutos
        ? {}
        : {
            [D.bottonG.id]: 4,
            [D.bottonP.id]: 3,
            [D.chaveiro.id]: -1,
            [D.ima.id]: 5,
            [D.inativo.id]: 2,
          },
      porLote: {},
    }),
    doc(`${EMPRESA}/Estoques/${D.depFeira}`, {
      atualizadoEm: criadoEm,
      ultimaOperacao: 'semente',
      schemaVersao: 2,
      lojaIds: [LOJA_ID],
      porVariante: op.semProdutos ? {} : { [D.bottonG.id]: 6 },
      porLote: {},
    }),
    doc(`${LOJA}/Origens/${D.origemAlpha.id}`, {
      ...meta,
      nome: D.origemAlpha.nome,
      nomeBusca: buscaDe(D.origemAlpha.nome),
      depositoId: D.depFeira,
    }),
    doc(`${LOJA}/Origens/${D.origemBeta.id}`, {
      ...meta,
      nome: D.origemBeta.nome,
      nomeBusca: buscaDe(D.origemBeta.nome),
      depositoId: null,
    }),
    doc(`${EMPRESA}/Categorias/${D.catBottons.id}`, {
      ...meta,
      nome: D.catBottons.nome,
      nomeBusca: buscaDe(D.catBottons.nome),
    }),
    doc(`${EMPRESA}/Categorias/${D.catChaveiros.id}`, {
      ...meta,
      nome: D.catChaveiros.nome,
      nomeBusca: buscaDe(D.catChaveiros.nome),
    }),
    doc(`${EMPRESA}/Categorias/${D.catAdesivos.id}`, {
      ...meta,
      nome: D.catAdesivos.nome,
      nomeBusca: buscaDe(D.catAdesivos.nome),
    }),
    doc(`${EMPRESA}/Colecoes/${D.colAurora.id}`, {
      ...meta,
      nome: D.colAurora.nome,
      nomeBusca: buscaDe(D.colAurora.nome),
    }),
    doc(`${EMPRESA}/Colecoes/${D.colBrisa.id}`, {
      ...meta,
      nome: D.colBrisa.nome,
      nomeBusca: buscaDe(D.colBrisa.nome),
    }),
    ...entidadeVersionada(`${LOJA}/Configuracoes/formasPagamento`, {
      ...meta,
      atualizadoEm: diasAtras(30),
      metodos: {
        pix: {
          habilitado: true,
          taxa: { ativo: false, modo: 'percentual', bp: 0 },
          desconto: { ativo: true, modo: 'percentual', bp: 1000 },
        },
        debito: {
          habilitado: true,
          taxa: { ativo: true, modo: 'percentual', bp: 200 },
          desconto: { ativo: false, modo: 'percentual', bp: 0 },
        },
        dinheiro: {
          habilitado: true,
          taxa: { ativo: false, modo: 'percentual', bp: 0 },
          desconto: { ativo: true, modo: 'valor', centavos: 200 },
        },
        credito: {
          habilitado: true,
          taxa: { ativo: false, modo: 'percentual', bp: 0 },
          desconto: { ativo: false, modo: 'percentual', bp: 0 },
        },
      },
    }),
    ...entidadeVersionada(`${LOJA}/RegrasPreco/${D.regraBeta}`, {
      ...meta,
      nome: `Regra - ${D.origemBeta.nome}`,
      ativo: true,
      comissao: { modo: 'percentual', bp: 500 },
      descontoPadrao: { modo: 'percentual', bp: 1000 },
      precosPorProdutoCentavos: { [D.bottonG.id]: 800 },
      precosPorCategoriaCentavos: { [D.catChaveiros.id]: 2000 },
      precosPorColecaoCentavos: {},
    }),
  ];

  if (!op.semProdutos) {
    lista.push(
      ...produto(D.bottonG, { categoriaId: D.catBottons.id, colecaoId: D.colAurora.id }),
      ...produto(D.bottonP, { categoriaId: D.catBottons.id, colecaoId: D.colBrisa.id }),
      ...produto(D.chaveiro, { categoriaId: D.catChaveiros.id }),
      ...produto(D.adesivo, { categoriaId: D.catAdesivos.id, colecaoId: D.colBrisa.id }),
      ...produto(D.ima),
      ...produto(D.inativo, { categoriaId: D.catBottons.id, ativo: false }),
    );
  }

  if (!op.semPromocoes) {
    lista.push(
      ...entidadeVersionada(`${EMPRESA}/Promocoes/${D.promoBottons.id}`, {
        ...meta,
        nome: D.promoBottons.nome,
        ativo: true,
        tipo: 'quantidade',
        tipoAlvo: 'categoria',
        alvoIds: [D.catBottons.id],
        quantidadeMinima: 3,
        modoAplicacao: 'lote',
        desconto: { modo: 'valor', centavos: 500 },
        escopo: { lojaIds: null, origemIds: null },
        ordem: 0,
      }),
    );
  }

  if (!op.semVendas) {
    lista.push(...vendasSinteticas(diasAtras, meta));
  }
  return lista;
}
