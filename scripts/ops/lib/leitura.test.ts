// Lista fechada de leitura (F0-T03, R-0014): qualquer operação fora dela é recusada antes de sair da máquina.
import { describe, expect, it } from 'vitest';
import { exigirOperacaoDeLeitura, mascararEmail, PROJETO_PRODUCAO as P } from './leitura.mjs';

const FS = `https://firestore.googleapis.com/v1/projects/${P}/databases/(default)`;
const HOSTING = `https://firebasehosting.googleapis.com/v1beta1/sites/${P}`;
const REGRAS = `https://firebaserules.googleapis.com/v1/projects/${P}`;
const AUTH = `https://identitytoolkit.googleapis.com`;

describe('exigirOperacaoDeLeitura', () => {
  it.each([
    ['GET', FS],
    ['GET', `${FS}/collectionGroups/-/indexes`],
    ['GET', `${FS}/documents/Produtos?pageSize=300&pageToken=abc`],
    ['GET', `${FS}/documents/Vendas/v1/Itens/i1`],
    ['POST', `${FS}/documents:runQuery`],
    ['POST', `${FS}/documents:runAggregationQuery`],
    ['POST', `${FS}/documents:listCollectionIds`],
    ['POST', `${FS}/documents/Vendas/v1:listCollectionIds`],
    ['GET', `${HOSTING}/channels/live/releases?pageSize=1`],
    ['GET', `${HOSTING}/versions/39964d4e00eab0fe/files`],
    ['GET', `${REGRAS}/releases`],
    ['GET', `${REGRAS}/rulesets/abc-123`],
    ['GET', `${AUTH}/admin/v2/projects/${P}/config`],
    ['POST', `${AUTH}/v1/projects/${P}/accounts:query`],
    ['GET', `https://firebasestorage.googleapis.com/v1beta/projects/${P}/buckets`],
  ])('aceita %s %s', (metodo, url) => {
    expect(() => exigirOperacaoDeLeitura(metodo, url)).not.toThrow();
  });

  it.each([
    ['POST', `${FS}/documents:commit`],
    ['POST', `${FS}/documents:batchWrite`],
    ['POST', `${FS}/documents:beginTransaction`],
    ['POST', `${FS}/documents/Produtos`],
    ['PATCH', `${FS}/documents/Produtos/p1`],
    ['DELETE', `${FS}/documents/Produtos/p1`],
    ['GET', `${FS}/documents/Produtos/p1:beginTransaction`],
    ['GET', `${FS}/documents/Produtos#x`],
    ['get', FS],
    ['GET', FS.replace('https:', 'http:')],
    ['GET', FS.replace('googleapis.com', 'googleapis.com.exemplo.net')],
    ['GET', `https://exemplo.net/?u=${FS}`],
    ['POST', `${AUTH}/v1/projects/${P}/accounts:update`],
    ['POST', `${AUTH}/v1/projects/${P}/accounts:delete`],
    ['PATCH', `${AUTH}/admin/v2/projects/${P}/config`],
    ['POST', `${HOSTING}/channels/live/releases`],
    ['POST', `${REGRAS}/releases`],
    ['PATCH', `${REGRAS}/releases/cloud.firestore`],
  ])('recusa %s %s', (metodo, url) => {
    expect(() => exigirOperacaoDeLeitura(metodo, url)).toThrow('Operação recusada (fora da lista de leitura)');
  });
});

describe('mascararEmail', () => {
  it('mostra só as 3 primeiras letras', () => {
    expect(mascararEmail('fulano@exemplo.com')).toBe('ful…');
  });

  it('sem e-mail', () => {
    expect(mascararEmail(undefined)).toBe('(sem e-mail)');
  });
});
