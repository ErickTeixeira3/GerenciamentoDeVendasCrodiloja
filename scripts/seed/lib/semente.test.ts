// Semente anonimizada (F0-T06): e-mails trocados em qualquer lugar, ids e UIDs mantidos.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { criarAnonimizador, emailsReais, montarSemente, referenciasNoProjeto } from './semente.mjs';

const doc = (caminho: string, fields: Record<string, unknown>) => ({
  name: `projects/crodiloja-599eb/databases/(default)/documents/${caminho}`,
  fields,
});
const contas = [
  { uid: 'u-b', email: 'Bia@Exemplo.com', createdAt: '2026-10-15T00:00:00.000Z' },
  { uid: 'u-a', email: 'ana@exemplo.com', createdAt: '2026-10-09T00:00:00.000Z' },
  { uid: 'u-x', email: 'estranho@gmail.com', createdAt: '2026-11-22T00:00:00.000Z', disabled: true },
];

describe('montarSemente', () => {
  const semente = montarSemente({
    contas,
    colecoes: {
      Vendas: [
        doc('Vendas/v1', {
          criadoPor: { stringValue: 'ana@exemplo.com' },
          historicoLogs: {
            arrayValue: {
              values: [
                {
                  mapValue: {
                    fields: {
                      por: { stringValue: 'BIA@exemplo.com' },
                      detalhes: { stringValue: 'x por outro@site.com.br' },
                    },
                  },
                },
              ],
            },
          },
        }),
      ],
      Produtos: [doc('Produtos/p1', { mapa: { mapValue: { fields: { 'ana@exemplo.com': { integerValue: '1' } } } } })],
    },
  });

  it('numera as contas pela ordem de criação e mantém UIDs e a conta desabilitada', () => {
    expect(semente.contas).toEqual([
      { uid: 'u-a', email: 'usuario1@teste.local', desabilitada: false },
      { uid: 'u-b', email: 'usuario2@teste.local', desabilitada: false },
      { uid: 'u-x', email: 'usuario3@teste.local', desabilitada: true },
    ]);
  });

  it('troca e-mails em campos, listas, textos e chaves, sem diferenciar maiúsculas', () => {
    const texto = JSON.stringify(semente.documentos);
    expect(emailsReais(semente.documentos)).toEqual([]);
    expect(texto).toContain('"criadoPor":{"stringValue":"usuario1@teste.local"}');
    expect(texto).toContain('"por":{"stringValue":"usuario2@teste.local"}');
    expect(texto).toContain('x por usuario4@teste.local'); // e-mail sem conta ganha o próximo número
    expect(texto).toContain('"usuario1@teste.local":{"integerValue":"1"}');
  });

  it('mantém os ids, as coleções e as contagens', () => {
    expect(semente.documentos.map((d: { caminho: string }) => d.caminho)).toEqual(['Produtos/p1', 'Vendas/v1']);
    expect(semente.contagens).toEqual({ Produtos: 1, Vendas: 1 });
  });

  it('nunca deixa e-mail real, qualquer que seja o texto', () => {
    fc.assert(
      fc.property(fc.array(fc.oneof(fc.emailAddress(), fc.string())), (textos) => {
        const anon = criarAnonimizador([]);
        expect(emailsReais(anon.valor(textos))).toEqual([]);
      }),
    );
  });
});

describe('referenciasNoProjeto', () => {
  it('troca só o projeto das referências', () => {
    const fields = {
      colecao: { referenceValue: 'projects/crodiloja-599eb/databases/(default)/documents/Colecoes/c1' },
      nome: { stringValue: 'projects/crodiloja-599eb/x' },
    };
    expect(referenciasNoProjeto(fields, 'demo-x')).toEqual({
      colecao: { referenceValue: 'projects/demo-x/databases/(default)/documents/Colecoes/c1' },
      nome: { stringValue: 'projects/crodiloja-599eb/x' },
    });
  });
});
