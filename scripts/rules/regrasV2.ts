// As regras v2 do app (F6-T06.b, promovidas na F6-T02.f): lê as funções comuns e os trechos da plataforma e de cada
// módulo de dados (`regras.rules`, ao lado do `modulo.dados.ts`) e monta com os esquemas e as ações declaradas em
// `firestore.rules` (D-76).
import fs from 'node:fs';
import path from 'node:path';

import { ACOES_DECLARADAS, COLECOES_DECLARADAS, MODULOS_DE_DADOS } from '@app/modulos';
import { ACOES_DA_PLATAFORMA } from '@plataforma/acesso/acesso';
import { TETO_DO_ESTOQUE_DELTA } from '@plataforma/infra/esquemas/plataforma';

import { TODOS_OS_ESQUEMAS } from '../modelo/manifestos';
import type { LoteDeReferencia } from './acessos';
import { montarRegras, type Fragmento, type Montagem } from './montar';

export const ARQUIVO_DAS_REGRAS_V2 = 'firestore.rules';
/** Entradas do `estoqueDelta` conferidas sem laço: o teto do esquema da auditoria (F6-T06.b). */
export const TETO_DO_ESTOQUE = TETO_DO_ESTOQUE_DELTA;
/** Lojas com papel próprio por membro. */
export const TETO_DE_LOJAS_DO_MEMBRO = 10;
/** Coleções da raiz (v1) mantidas em arquivo somente leitura para o admin da plataforma (M015, F10-T01). */
export const COLECOES_ARQUIVO_RAIZ_V1 = [
  'Categorias',
  'Colecoes',
  'Configuracoes',
  'Depositos',
  'Eventos',
  'Produtos',
  'Promocoes',
  'RegrasPreco',
  'Vendas',
] as const;

/**
 * O maior lote real (RSK-24, R-0198): a venda grava a venda, o saldo do depósito, o resumo do dia, o uso do mês e a
 * auditoria. O cabeçalho do `firestore.rules` mostra a soma; o `acessos.test.ts` mede o mesmo lote no emulador.
 */
export const LOTE_DA_VENDA: LoteDeReferencia = {
  nome: 'venda',
  documentos: [
    ['/Empresas/{e}/Lojas/{l}/Vendas/{id}', 'create'],
    ['/Empresas/{e}/Estoques/{dep}', 'update'],
    ['/Empresas/{e}/Lojas/{l}/Resumos/{dia}', 'create'],
    ['/Empresas/{e}/Uso/{mes}', 'create'],
    ['/Empresas/{e}/Auditoria/{id}', 'create'],
  ],
};

/**
 * O lote que cria ou encerra uma loja (F12-T01, D-89): a loja, a cópia `situacaoLojas` na empresa, o `Uso/atual` e as
 * duas auditorias (a da loja, que o uso aponta, e a da empresa).
 */
const LOTE_DA_LOJA: LoteDeReferencia = {
  nome: 'loja',
  documentos: [
    ['/Empresas/{e}/Lojas/{l}', 'create'],
    ['/Empresas/{e}', 'update'],
    ['/Empresas/{e}/Uso/atual', 'update'],
    ['/Empresas/{e}/Auditoria/{id}', 'create'],
    ['/Empresas/{e}/Auditoria/{id}', 'create'],
  ],
};

/**
 * As entidades que movem o estoque, na frente da conferência da auditoria (F12-T02): o lote delas confere o
 * `estoqueDelta` inteiro numa avaliação, perto do limite de 1.000 expressões (R-0198), e cada comparação a menos conta.
 */
export const ENTIDADES_DO_ESTOQUE_NA_AUDITORIA = ['Venda', 'Movimento', 'Reposicao'] as const;

const ler = (raiz: string, arquivo: string) => fs.readFileSync(path.join(raiz, arquivo), 'utf8').replace(/\r\n/g, '\n');

/**
 * As ações que o trecho de um dono pode citar (F12-T07, AF-23; D-72): as da plataforma, as do próprio módulo e as dos
 * módulos que ele declara em `dependeDe`. Assim, mudar as ações de um módulo não quebra em silêncio o trecho de outro.
 */
export function acoesVisiveisDe(dono: string): ReadonlySet<string> {
  const modulo = MODULOS_DE_DADOS.find((m) => m.id === dono);
  const donos = modulo ? [modulo.id, ...modulo.dependeDe] : [];
  const visiveis = new Set(Object.keys(ACOES_DA_PLATAFORMA));
  for (const m of MODULOS_DE_DADOS.filter((x) => donos.includes(x.id))) {
    for (const acao of Object.keys(m.acoes ?? {})) visiveis.add(acao);
  }
  return visiveis;
}

/** Os trechos: o da plataforma e o de cada módulo de dados que declara coleções, na ordem dos módulos. */
export function fragmentosDoApp(raiz: string): Fragmento[] {
  const fontes = [
    { dono: 'plataforma', arquivo: 'src/plataforma/regras.rules' },
    ...MODULOS_DE_DADOS.filter((m) => m.colecoes.length > 0).map((m) => ({
      dono: m.id,
      arquivo: `src/modulos/${m.id}/regras.rules`,
    })),
  ];
  return fontes.map((f) => ({ ...f, texto: ler(raiz, f.arquivo), acoesVisiveis: acoesVisiveisDe(f.dono) }));
}

export function montarRegrasV2(raiz: string, opcoes: { tetoDoEstoque?: number } = {}): Montagem {
  return montarRegras({
    declaracoes: COLECOES_DECLARADAS,
    esquemas: TODOS_OS_ESQUEMAS,
    acoes: ACOES_DECLARADAS.entradas(),
    comuns: ler(raiz, 'scripts/rules/comuns.rules'),
    fragmentos: fragmentosDoApp(raiz),
    tetoDoEstoque: opcoes.tetoDoEstoque ?? TETO_DO_ESTOQUE,
    tetoDeLojasDoMembro: TETO_DE_LOJAS_DO_MEMBRO,
    arquivoRaiz: COLECOES_ARQUIVO_RAIZ_V1,
    lotes: [LOTE_DA_VENDA, LOTE_DA_LOJA],
    primeiroNaAuditoria: ENTIDADES_DO_ESTOQUE_NA_AUDITORIA,
  });
}
