// Matriz de permissões do plano §5.5 (D-46, D-57; F6-T06.b), escrita aqui como dado independente: não vem das ações
// declaradas nem do `acesso.ts`, para o teste não confirmar a si mesmo. Cada linha é uma ação da tabela do plano,
// feita como o app faz (o lote inteiro), por cada papel: o admin (claim, sem ser membro), o titular, o gerente da
// empresa, o gerente da loja 1 e o vendedor da loja 1.
import { afterAll, beforeAll, describe, it } from 'vitest';

import { op, sementeDasOperacoes, VENDA_DA_SEMENTE } from './operacoes';
import {
  A,
  CONTA_DO_PAPEL,
  conferir,
  encerrarAmbiente,
  INATIVO,
  iniciarAmbiente,
  L1,
  ler,
  type Papel,
  semear,
  VENDEDOR_L2,
} from './suporte';

const S = true;
const N = false;
type Linha = readonly [
  admin: boolean,
  titular: boolean,
  gerenteEmpresa: boolean,
  gerenteLoja: boolean,
  vendedor: boolean,
];
const PAPEIS: readonly Papel[] = ['admin', 'titular', 'gerenteEmpresa', 'gerenteLoja', 'vendedor'];

/** Linha da tabela do plano → as operações que a provam. */
const MATRIZ: readonly (readonly [string, Linha, readonly (readonly [string, (uid: string) => Promise<unknown>])[]])[] =
  [
    ['Criar empresas', [S, N, N, N, N], [['empresa', (uid) => op.criarEmpresa(uid)]]],
    [
      'Ver o plano e o uso do mês da empresa',
      [S, S, S, N, N],
      [['ler Uso/{mes}', (uid) => ler(uid, `Empresas/${A}/Uso/2026-12`)]],
    ],
    [
      'Ver o uso atual, para o "N de M" de um cadastro com limite (D-102)',
      [S, S, S, S, N],
      [['ler Uso/atual', (uid) => ler(uid, `Empresas/${A}/Uso/atual`)]],
    ],
    [
      'Criar e encerrar lojas da empresa, dentro do limite',
      [S, S, N, N, N],
      [
        ['criar', (uid) => op.criarLoja(uid)],
        ['encerrar', (uid) => op.encerrarLoja(uid)],
      ],
    ],
    [
      'Equipe: gerentes da empresa',
      [S, S, N, N, N],
      [['gerente da empresa', (uid) => op.criarMembro(uid, 'gerente', {})]],
    ],
    [
      'Equipe: o titular (D-93: só o admin cria, muda ou transfere)',
      [S, N, N, N, N],
      [['outro titular', (uid) => op.criarMembro(uid, 'titular', {}, 'titular-novo')]],
    ],
    [
      'Equipe: gerentes de loja',
      [S, S, S, N, N],
      [['gerente da loja 1', (uid) => op.criarMembro(uid, null, { [L1]: 'gerente' })]],
    ],
    [
      'Equipe: vendedores da própria loja',
      [S, S, S, S, N],
      [['vendedor da loja 1', (uid) => op.criarMembro(uid, null, { [L1]: 'vendedor' })]],
    ],
    [
      'Equipe: vendedores de outra loja',
      [S, S, S, N, N],
      [['vendedor da loja 2', (uid) => op.criarMembro(uid, null, { 'loja-2': 'vendedor' })]],
    ],
    [
      'Ver a equipe da própria loja (D-94)',
      [S, S, S, S, N],
      [['ler outro vendedor da loja 1', (uid) => ler(uid, `Empresas/${A}/Membros/${INATIVO}`)]],
    ],
    [
      'Ver a equipe de outra loja (D-94)',
      [S, S, S, N, N],
      [['ler o vendedor da loja 2', (uid) => ler(uid, `Empresas/${A}/Membros/${VENDEDOR_L2}`)]],
    ],
    [
      'Catálogo: produtos, categorias, coleções, fotos, promoções e depósitos',
      [S, S, S, N, N],
      [
        ['produto', (uid) => op.criarProduto(uid)],
        ['categoria', (uid) => op.criarCategoria(uid)],
        ['coleção', (uid) => op.criarColecao(uid)],
        ['foto', (uid) => op.criarFoto(uid)],
        ['custo do produto', (uid) => op.criarCusto(uid)],
        ['promoção', (uid) => op.criarPromocao(uid)],
        ['depósito', (uid) => op.criarDeposito(uid)],
      ],
    ],
    [
      'Ver custo e lucro',
      [S, S, S, S, N],
      [['ler ProdutosCustos', (uid) => ler(uid, `Empresas/${A}/ProdutosCustos/prod-1`)]],
    ],
    [
      'Origens, regras de preço, formas de pagamento, perfil da loja e depósito padrão',
      [S, S, S, S, N],
      [
        ['origem', (uid) => op.criarOrigem(uid)],
        ['regra de preço', (uid) => op.criarRegraPreco(uid)],
        ['formas de pagamento', (uid) => op.configurarPagamentos(uid)],
        ['perfil da loja', (uid) => op.perfilDaLoja(uid)],
        ['depósito padrão da loja', (uid) => op.configurarEstoque(uid)],
      ],
    ],
    ['Vender no PDV', [S, S, S, S, S], [['lote da venda', (uid) => op.vender(uid)]]],
    [
      'Ver o histórico de vendas',
      [S, S, S, S, S],
      [['ler a venda', (uid) => ler(uid, `Empresas/${A}/Lojas/${L1}/Vendas/${VENDA_DA_SEMENTE}`)]],
    ],
    [
      'Editar ou cancelar qualquer venda da loja, sem prazo',
      [S, S, S, S, S],
      [
        ['editar', (uid) => op.editarVenda(uid)],
        ['cancelar', (uid) => op.cancelarVenda(uid)],
      ],
    ],
    ['Ajustar estoque nos depósitos da loja', [S, S, S, S, S], [['ajuste', (uid) => op.ajustarEstoque(uid)]]],
    [
      'Auditoria da loja',
      [S, S, S, S, N],
      [['ler', (uid) => ler(uid, `Empresas/${A}/Auditoria/Venda-${VENDA_DA_SEMENTE}-1`)]],
    ],
    ['Auditoria da empresa', [S, S, S, N, N], [['ler', (uid) => ler(uid, `Empresas/${A}/Auditoria/Produto-prod-1-1`)]]],
  ];

beforeAll(() => iniciarAmbiente('matriz'));
afterAll(() => encerrarAmbiente());

describe('matriz de permissões (plano §5.5)', () => {
  for (const [acao, linha, operacoes] of MATRIZ) {
    for (const [nome, fazer] of operacoes) {
      it(`${acao}: ${nome}`, async () => {
        for (const [i, papel] of PAPEIS.entries()) {
          await semear(sementeDasOperacoes());
          await conferir(papel, linha[i] as boolean, fazer(CONTA_DO_PAPEL[papel]));
        }
      });
    }
  }
});
