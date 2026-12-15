// Raiz v1 sintética para os testes das migrações (F6-T04): nenhum dado real (R-0017). Cobre os casos que as
// migrações tratam: depósito padrão e de teste, origem de teste, produto com foto, com `ativo: null`, com estoque só
// no total (A2) e com logs; venda sem depósito (D-36), com desconto manual, com promoção, sem auditoria (R-0012) e
// cancelada. Os UIDs são os da configuração da empresa (`scripts/migrations/lib/empresas.ts`); os e-mails, de teste.
import type { DadosDaRaiz, DocDaRaiz } from '../../scripts/migrations/lib/contexto';
import { EMPRESAS } from '../../scripts/migrations/lib/empresas';
import { instante, Referencia, type Documento } from '../../scripts/migrations/lib/valores';

const E = EMPRESAS['crodiloja']!;
export const TITULAR = E.titularUid;
export const GERENTE = E.gerentesUids[0]!;
export const ADMIN = E.adminsUids[0]!;
export const LIDA_EM = '2026-12-01T12:00:00.000000Z';

const em = (dia: number, hora = 15) =>
  instante(`2026-11-${String(dia).padStart(2, '0')}T${String(hora).padStart(2, '0')}:00:00Z`);
const meta = (dia: number): Documento => ({ criadoEm: em(dia), atualizadoEm: em(dia), criadoPorUid: TITULAR });
const doc = (id: string, dados: Documento): DocDaRaiz => ({ id, dados });
const ref = (caminho: string) => new Referencia(`projects/semente/databases/(default)/documents/${caminho}`);
/** Uma imagem PNG de 1×1 em base64, para a foto do produto. */
export const FOTO =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const item = (
  produtoId: string,
  nome: string,
  quantidade: number,
  preco: number,
  extra: Documento = {},
): Documento => ({
  produtoId,
  nome,
  quantidade,
  precoUnitario: preco,
  precoOriginal: preco,
  subtotal: preco * quantidade,
  precoCusto: 4,
  categoriaId: 'cat1',
  ...extra,
});

export function raizSintetica(): DadosDaRaiz {
  const colecoes = new Map<string, DocDaRaiz[]>([
    ['Categorias', [doc('cat1', { nome: 'Camisetas', ...meta(1) }), doc('cat2', { nome: 'Bonés', ...meta(1) })]],
    ['Colecoes', [doc('col1', { nome: 'Verão', ...meta(1) })]],
    [
      'Depositos',
      [
        doc('dep1', { nome: 'Loja', padrao: true, ...meta(1) }),
        doc('dep2', { nome: 'Feira', padrao: false, ...meta(2) }),
        doc('dep3', { nome: 'Testes', padrao: false, ...meta(3) }),
      ],
    ],
    [
      'Eventos',
      [
        doc('ev1', { nome: 'Loja física', depositoId: 'dep1', ...meta(1) }),
        doc('ev2', { nome: 'Feira de domingo', depositoId: 'dep2', ...meta(2) }),
        doc('ev3', { nome: 'Evento teste', depositoId: 'dep3', ...meta(3) }),
      ],
    ],
    [
      'Produtos',
      [
        doc('p1', {
          nome: 'Camiseta',
          preco: 50,
          precoCusto: 20,
          categoria: 'cat1',
          colecao: ref('Colecoes/col1'),
          ativo: true,
          estoque: 10,
          estoquePorDeposito: { dep1: 7, dep2: 3 },
          fotoUrl: FOTO,
          historicoLogs: [
            {
              acao: 'REPOSICAO_LOTE',
              em: '2026-11-02T10:00:00Z',
              uid: TITULAR,
              alteracoes: { quantidadeAdicionada: 5, depositoId: 'dep1' },
            },
          ],
          ...meta(1),
        }),
        doc('p2', {
          nome: 'Boné',
          preco: 30.5,
          precoCusto: 10,
          categoria: 'cat2',
          colecao: null,
          ativo: null,
          estoque: 4,
          ...meta(1),
        }),
        doc('p3', {
          nome: 'Caneca',
          preco: 25,
          precoCusto: 8.333,
          categoria: 'cat1',
          estoque: 2,
          estoquePorDeposito: { dep1: 1, dep3: 1 },
          ...meta(2),
        }),
      ],
    ],
    [
      'RegrasPreco',
      [
        doc('r1', { origemId: 'ev2', nome: 'Feira', tipo: 'pct', valor: 10, ativo: true, ...meta(2) }),
        doc('r2', { origemId: 'ev3', nome: 'Teste', tipo: 'val', valor: 1, ativo: true, ...meta(3) }),
      ],
    ],
    [
      'Promocoes',
      [
        doc('pr1', {
          nome: 'Leve 2 camisetas',
          ativo: true,
          origemIds: ['todas'],
          tipoAlvo: 'categoria',
          alvoIds: ['cat1'],
          quantidadeMinima: 2,
          tipoDesconto: 'val',
          valorDesconto: 10,
          modoAplicacao: 'lote',
          ...meta(1),
        }),
      ],
    ],
    [
      'Configuracoes',
      [
        doc('formasPagamento', {
          pix: { ativo: true, tipo: 'pct', valor: 0 },
          credito: { taxa: { ativo: true, tipo: 'pct', valor: 3 }, desconto: { ativo: false, tipo: 'pct', valor: 0 } },
        }),
      ],
    ],
    [
      'Vendas',
      [
        doc('v1', {
          itens: [item('p1', 'Camiseta', 1, 50)],
          subtotal: 50,
          desconto: 0,
          valorTotal: 50,
          taxaPagamento: 0,
          comissao: 0,
          valorLiquido: 50,
          formaPagamento: 'pix',
          origemId: 'ev1',
          depositoId: 'dep1',
          criadoPor: 'usuario1@teste.local',
          criadoPorUid: TITULAR,
          ...meta(5),
        }),
        doc('v2', {
          itens: [item('p2', 'Boné', 2, 30.5, { categoriaId: 'cat2' })],
          subtotal: 61,
          desconto: 5,
          valorTotal: 56,
          taxaPagamento: 0,
          comissao: 0,
          valorLiquido: 56,
          formaPagamento: 'pix',
          eventoId: 'ev1',
          criadoPor: 'usuario2@teste.local',
          auditoriaDesconto: {
            natureza: 'MANUAL',
            foiEditadoManualmente: true,
            inputInformado: { tipo: 'val', valor: 5 },
          },
          ...meta(6),
          criadoPorUid: null,
        }),
        doc('v3', {
          itens: [item('p1', 'Camiseta', 2, 50)],
          subtotal: 100,
          desconto: 10,
          valorTotal: 90,
          taxaPagamento: 0,
          comissao: 0,
          valorLiquido: 90,
          formaPagamento: 'pix',
          origemId: 'ev1',
          depositoId: 'dep1',
          criadoPorUid: GERENTE,
          auditoriaDesconto: {
            natureza: 'PROMOCAO_AUTOMATICA',
            foiEditadoManualmente: false,
            inputInformado: { tipo: 'val', valor: 10 },
            promocoesAplicadas: [{ id: 'pr1', nome: 'Leve 2 camisetas', desconto: 10 }],
          },
          ...meta(7),
        }),
        doc('v4', {
          itens: [item('p3', 'Caneca', 1, 25)],
          subtotal: 25,
          desconto: 0,
          valorTotal: 25,
          taxaPagamento: 0,
          comissao: 0,
          valorLiquido: 25,
          formaPagamento: 'pix',
          origemId: 'ev3',
          depositoId: 'dep3',
          cancelada: true,
          excluidoEm: em(9),
          criadoPorUid: TITULAR,
          ...meta(8),
        }),
      ],
    ],
  ]);
  return {
    colecoes,
    contas: [
      { uid: TITULAR, email: 'usuario1@teste.local', nome: 'Titular', desabilitada: false, claims: {} },
      { uid: GERENTE, email: 'usuario2@teste.local', nome: null, desabilitada: false, claims: {} },
      { uid: ADMIN, email: 'usuario3@teste.local', nome: 'Admin', desabilitada: false, claims: { outra: 1 } },
    ],
    lidaEm: instante(LIDA_EM),
    descricao: 'raiz sintética',
  };
}
