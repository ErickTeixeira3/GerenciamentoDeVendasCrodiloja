// Restaurar depois de excluir nas regras v2 (F11-T01; AF-01, D-87; plano §4.6, passo 4): um documento excluído volta
// com `excluido: false`, a versão + 1 e a auditoria, por quem pode criar a entidade, e o cadastro contado consome o
// limite do plano de novo. Editar um documento excluído sem restaurar continua negado. Um membro de outra empresa e
// um de outra loja da mesma empresa são negados (AGENTS §2.13).
import { serverTimestamp } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

import { documentoValido, ONTEM } from './documentos';
import {
  A,
  conferir,
  empresa,
  encerrarAmbiente,
  GERENTE_LOJA,
  gravarEntidade,
  iniciarAmbiente,
  L1,
  L2,
  membro,
  semear,
  SEM_LIMITES,
  TITULAR,
  TITULAR_B,
  usoAtual,
  VENDEDOR,
} from './suporte';

const EMPRESA = `Empresas/${A}`;
const REGRA = `${EMPRESA}/Lojas/${L1}/RegrasPreco/orig-1`;
const FOTO = `${EMPRESA}/FotosProdutos/prod-1`;
/** Gerente de outra loja da mesma empresa (tem `regraPreco.editar` só na L2). */
const GERENTE_L2 = 'gerente-loja-2';

const excluidoOntem = {
  criadoEm: ONTEM,
  criadoPorUid: 'semente',
  atualizadoEm: ONTEM,
  atualizadoPorUid: 'semente',
  versao: 2,
  schemaVersao: 2,
  excluido: true,
  excluidoEm: ONTEM,
  excluidoPorUid: 'semente',
};
const regraExcluida = documentoValido('loja/RegrasPreco', { ...excluidoOntem, nome: 'Regra antiga', ativo: false });
const fotoExcluida = documentoValido('empresa/FotosProdutos', {
  ...excluidoOntem,
  dataUrl: 'data:image/webp;base64,AA',
  bytes: 1,
});
const RESTAURAR = { excluido: false, excluidoEm: null, excluidoPorUid: null };

function semearComExcluidos(limiteDeFotos: number | null = null) {
  return semear({
    [EMPRESA]: empresa({
      assinatura: {
        planoId: 'interno',
        planoVersao: 1,
        limites: { ...SEM_LIMITES, fotos: limiteDeFotos },
        recursos: {},
        testeAte: null,
        desde: ONTEM,
      },
    }),
    [`${EMPRESA}/Membros/${GERENTE_L2}`]: membro(GERENTE_L2, null, { [L2]: 'gerente' }),
    [`${EMPRESA}/Uso/atual`]: usoAtual({ lojas: 2, produtos: 1, depositos: 2, membros: 7, fotos: 0 }),
    [REGRA]: regraExcluida,
    [FOTO]: fotoExcluida,
  });
}

const restaurarRegra = (uid: string, dados: Record<string, unknown> = RESTAURAR) =>
  gravarEntidade({
    uid,
    caminho: REGRA,
    entidade: 'RegraPreco',
    id: 'orig-1',
    lojaId: L1,
    anterior: regraExcluida,
    dados: { ...dados, nome: 'Regra recriada', ativo: true },
    versionada: true,
    acao: 'restaurar',
  });

const restaurarFoto = (uid: string, opcoes: { semUso?: boolean } = {}) =>
  gravarEntidade({
    uid,
    caminho: FOTO,
    entidade: 'FotoProduto',
    id: 'prod-1',
    lojaId: null,
    anterior: fotoExcluida,
    dados: { ...RESTAURAR, dataUrl: 'data:image/webp;base64,BB', bytes: 1 },
    ...(opcoes.semUso ? {} : { uso: { campo: 'fotos', delta: 1 } }),
    acao: 'restaurar',
  });

beforeAll(() => iniciarAmbiente('restauracao'));
afterAll(() => encerrarAmbiente());
beforeEach(() => semearComExcluidos());

describe('restaurar depois de excluir (F11-T01, D-87)', () => {
  it('regra de preço: quem configura a loja recria sobre a excluída; os outros são negados', async () => {
    await conferir('titular', true, restaurarRegra(TITULAR));
    await semearComExcluidos();
    await conferir('gerente da loja', true, restaurarRegra(GERENTE_LOJA));
    await semearComExcluidos();
    await conferir('vendedor da loja', false, restaurarRegra(VENDEDOR));
    await conferir('gerente de outra loja da mesma empresa', false, restaurarRegra(GERENTE_L2));
    await conferir('titular de outra empresa', false, restaurarRegra(TITULAR_B));
  });

  it('editar um documento excluído sem restaurar continua negado', async () => {
    const ficaExcluida = { excluido: true, excluidoEm: serverTimestamp(), excluidoPorUid: TITULAR };
    await conferir('editar a regra excluída', false, restaurarRegra(TITULAR, ficaExcluida));
    await conferir(
      'restaurar sem limpar a marca da exclusão',
      false,
      restaurarRegra(TITULAR, { excluido: false, excluidoEm: ONTEM, excluidoPorUid: 'semente' }),
    );
  });

  it('foto: reanexar consome o limite de novo (Uso/atual +1); fora do limite, sem o uso ou de fora, negado', async () => {
    await conferir('titular, com o uso +1', true, restaurarFoto(TITULAR));
    await semearComExcluidos();
    await conferir('sem somar o uso', false, restaurarFoto(TITULAR, { semUso: true }));
    await conferir('gerente da loja (sem catalogo.editar, Q-29)', false, restaurarFoto(GERENTE_LOJA));
    await conferir('titular de outra empresa', false, restaurarFoto(TITULAR_B));
    await semearComExcluidos(0);
    await conferir('limite de fotos esgotado', false, restaurarFoto(TITULAR));
  });
});
