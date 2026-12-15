// Lista fechada de escrita (F0-T03, R-0017): só o commit dos documentos de um plano simulado, com pré-condição.
import { describe, expect, it } from 'vitest';
import {
  abrirSessaoDeEscrita,
  exigirEscritaDeRestauracao,
  exigirEscritaDoDesfazer,
  LIMITE_DO_LOTE,
  PROJETOS_COM_ESCRITA,
  raizDaApi,
} from './escrita.mjs';

const P = 'crodiloja-599eb';
const R = raizDaApi(P);
const nome = (caminho: string) => `projects/${P}/databases/(default)/documents/${caminho}`;
const permitidos = new Set([nome('Produtos/a'), nome('Produtos/b')]);
const criar = { update: { name: nome('Produtos/a'), fields: {} }, currentDocument: { exists: false } };
const sobrescrever = {
  update: { name: nome('Produtos/b'), fields: { x: { integerValue: '1' } } },
  currentDocument: { updateTime: '2026-12-08T00:00:00Z' },
};
/** A recusa começa sempre por "Escrita recusada:" e traz o motivo. */
function exigirRecusa(fazer: () => void, motivo: string) {
  expect(fazer).toThrow(/^Escrita recusada: /);
  expect(fazer).toThrow(motivo);
}
const chamada = (writes: unknown[]) => ({
  metodo: 'POST',
  url: `${R}/documents:commit`,
  corpo: { writes } as unknown,
  projeto: P,
  raiz: R,
  permitidos,
});

describe('raizDaApi', () => {
  it('monta a raiz na nuvem e no emulador', () => {
    expect(R).toBe(`https://firestore.googleapis.com/v1/projects/${P}/databases/(default)`);
    expect(raizDaApi('demo-x', 'http://127.0.0.1:8180')).toBe(
      'http://127.0.0.1:8180/v1/projects/demo-x/databases/(default)',
    );
  });
});

describe('exigirEscritaDeRestauracao', () => {
  it('aceita o commit de documentos do plano, com pré-condição', () => {
    expect(() => exigirEscritaDeRestauracao(chamada([criar, sobrescrever]))).not.toThrow();
  });

  it(`aceita um lote de ${LIMITE_DO_LOTE} escritas`, () => {
    expect(() => exigirEscritaDeRestauracao(chamada(Array(LIMITE_DO_LOTE).fill(criar)))).not.toThrow();
  });

  it.each([
    ['GET', { metodo: 'GET' }, `não é o commit do projeto ${P}`],
    ['outro endpoint (batchWrite)', { url: `${R}/documents:batchWrite` }, `não é o commit do projeto ${P}`],
    ['outro projeto na URL', { url: `${raizDaApi('outro')}/documents:commit` }, `não é o commit do projeto ${P}`],
    ['corpo com transaction', { corpo: { writes: [criar], transaction: 'x' } }, 'o corpo só pode ter "writes"'],
    ['corpo sem writes', { corpo: {} }, 'o corpo só pode ter "writes"'],
  ])('recusa %s', (_, mudanca, motivo) => {
    exigirRecusa(() => exigirEscritaDeRestauracao({ ...chamada([criar]), ...mudanca }), motivo);
  });

  it.each([
    ['delete', [{ delete: nome('Produtos/a') }], 'cada escrita precisa ser só "update" com "currentDocument"'],
    [
      'update sem pré-condição',
      [{ update: criar.update }],
      'cada escrita precisa ser só "update" com "currentDocument"',
    ],
    [
      'transform junto',
      [{ ...criar, updateTransforms: [] }],
      'cada escrita precisa ser só "update" com "currentDocument"',
    ],
    [
      'updateMask',
      [{ ...criar, updateMask: { fieldPaths: ['x'] } }],
      'cada escrita precisa ser só "update" com "currentDocument"',
    ],
    [
      'campo extra no update',
      [{ ...criar, update: { ...criar.update, createTime: 'x' } }],
      'o "update" só pode ter "name" e "fields"',
    ],
    [
      'documento fora do plano',
      [{ ...criar, update: { name: nome('Vendas/z'), fields: {} } }],
      'documento fora do plano simulado',
    ],
    [
      'documento de outro projeto',
      [{ ...criar, update: { name: 'projects/outro/databases/(default)/documents/Produtos/a', fields: {} } }],
      `documento fora do projeto ${P}`,
    ],
    ['exists: true', [{ ...criar, currentDocument: { exists: true } }], 'a pré-condição precisa ser'],
    ['pré-condição vazia', [{ ...criar, currentDocument: {} }], 'a pré-condição precisa ser'],
    [
      'pré-condição dupla',
      [{ ...criar, currentDocument: { exists: false, updateTime: 't' } }],
      'a pré-condição precisa ser',
    ],
    ['lote vazio', [], `o lote precisa ter de 1 a ${LIMITE_DO_LOTE} escritas`],
    [
      `lote de ${LIMITE_DO_LOTE + 1}`,
      Array(LIMITE_DO_LOTE + 1).fill(criar),
      `o lote precisa ter de 1 a ${LIMITE_DO_LOTE} escritas`,
    ],
  ])('recusa %s', (_, writes, motivo) => {
    exigirRecusa(() => exigirEscritaDeRestauracao(chamada(writes)), motivo);
  });
});

describe('exigirEscritaDoDesfazer (F6-T04)', () => {
  const apagar = { delete: nome('Produtos/a'), currentDocument: { updateTime: '2026-12-14T00:00:00Z' } };

  it('aceita apagar e restaurar documentos do plano, com pré-condição', () => {
    expect(() => exigirEscritaDoDesfazer(chamada([apagar, sobrescrever]))).not.toThrow();
    expect(() => exigirEscritaDoDesfazer(chamada(Array(LIMITE_DO_LOTE).fill(apagar)))).not.toThrow();
  });

  it.each([
    ['apagar sem pré-condição', [{ delete: nome('Produtos/a') }], 'cada exclusão precisa ser só "delete"'],
    [
      'apagar com exists: false',
      [{ ...apagar, currentDocument: { exists: false } }],
      'a pré-condição de uma exclusão precisa ser um "updateTime"',
    ],
    ['apagar fora do plano', [{ ...apagar, delete: nome('Produtos/z') }], 'documento fora do plano simulado'],
    [
      'apagar em outro projeto',
      [{ ...apagar, delete: 'projects/x/databases/(default)/documents/A/a' }],
      'fora do projeto',
    ],
    ['apagar e transformar', [{ ...apagar, transform: {} }], 'cada exclusão precisa ser só "delete"'],
    ['uma restauração sem pré-condição', [apagar, { update: criar.update }], 'cada escrita precisa ser só "update"'],
    ['lote vazio', [], `o lote precisa ter de 1 a ${LIMITE_DO_LOTE} escritas`],
    ['lote grande', Array(LIMITE_DO_LOTE + 1).fill(apagar), `o lote precisa ter de 1 a ${LIMITE_DO_LOTE} escritas`],
  ])('recusa %s', (_, writes, motivo) => {
    exigirRecusa(() => exigirEscritaDoDesfazer(chamada(writes)), motivo);
  });

  it('recusa outro endpoint e outro corpo', () => {
    exigirRecusa(() => exigirEscritaDoDesfazer({ ...chamada([apagar]), metodo: 'DELETE' }), 'não é o commit');
    exigirRecusa(
      () => exigirEscritaDoDesfazer({ ...chamada([apagar]), corpo: { writes: [apagar], transaction: 'x' } }),
      'o corpo só pode ter "writes"',
    );
  });
});

describe('abrirSessaoDeEscrita (F0-T08)', () => {
  it('só grava na produção ou na homologação', async () => {
    expect([...PROJETOS_COM_ESCRITA].sort()).toEqual(['crodiloja-599eb', 'crodiloja-hml']);
    await expect(abrirSessaoDeEscrita('.', 'outro-projeto')).rejects.toThrow(
      'o projeto outro-projeto não é a produção nem a homologação',
    );
  });
});
