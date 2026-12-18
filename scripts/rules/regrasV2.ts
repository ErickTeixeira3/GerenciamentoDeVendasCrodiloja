// As regras v2 do app (F6-T06.b, promovidas na F6-T02.f): lê as funções comuns e os trechos da plataforma e de cada
// módulo de dados (`regras.rules`, ao lado do `modulo.dados.ts`) e monta com os esquemas e as ações declaradas em
// `firestore.rules` (D-76).
import fs from 'node:fs';
import path from 'node:path';

import { ACOES_DECLARADAS, COLECOES_DECLARADAS, MODULOS_DE_DADOS } from '@app/modulos';
import { TETO_DO_ESTOQUE_DELTA } from '@plataforma/infra/esquemas/plataforma';

import { TODOS_OS_ESQUEMAS } from '../modelo/manifestos';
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

const ler = (raiz: string, arquivo: string) => fs.readFileSync(path.join(raiz, arquivo), 'utf8').replace(/\r\n/g, '\n');

/** Os trechos: o da plataforma e o de cada módulo de dados que declara coleções, na ordem dos módulos. */
export function fragmentosDoApp(raiz: string): Fragmento[] {
  const fontes = [
    { dono: 'plataforma', arquivo: 'src/plataforma/regras.rules' },
    ...MODULOS_DE_DADOS.filter((m) => m.colecoes.length > 0).map((m) => ({
      dono: m.id,
      arquivo: `src/modulos/${m.id}/regras.rules`,
    })),
  ];
  return fontes.map((f) => ({ ...f, texto: ler(raiz, f.arquivo) }));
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
  });
}
