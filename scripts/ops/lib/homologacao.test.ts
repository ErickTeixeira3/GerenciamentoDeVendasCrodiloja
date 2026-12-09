// Lista fechada da homologação (F0-T08): só o projeto crodiloja-hml, nunca a produção.
import { describe, expect, it } from 'vitest';
import { exigirOperacaoNaHomologacao, PROJETO_HML, URLS } from './homologacao.mjs';

describe('exigirOperacaoNaHomologacao', () => {
  it.each([
    ['POST', URLS.habilitar('firestore')],
    ['POST', URLS.habilitar('identitytoolkit')],
    ['GET', URLS.operacao('operations/acf.p2-123.abc')],
    ['GET', URLS.banco],
    ['POST', URLS.criarBanco],
    ['POST', URLS.iniciarAuth],
    ['GET', URLS.configDoAuth],
    ['PATCH', `${URLS.configDoAuth}?updateMask=signIn.email.enabled,client.permissions.disabledUserSignup`],
    ['POST', URLS.contas],
    ['POST', `${URLS.contas}:lookup`],
    ['POST', `${URLS.contas}:update`],
  ])('aceita %s %s', (metodo, url) => {
    expect(() => exigirOperacaoNaHomologacao(metodo, url)).not.toThrow();
  });

  it.each([
    ['a mesma operação na produção', 'POST', URLS.contas.replace(PROJETO_HML, 'crodiloja-599eb')],
    ['a produção em qualquer parte da URL', 'GET', `${URLS.banco}?x=crodiloja-599eb`],
    ['outro projeto', 'GET', URLS.banco.replace(PROJETO_HML, 'outro-projeto')],
    ['outra API', 'POST', URLS.habilitar('firestore').replace('firestore.googleapis', 'compute.googleapis')],
    ['excluir conta', 'POST', `${URLS.contas}:delete`],
    ['excluir o banco', 'DELETE', URLS.banco],
    ['outro método', 'PUT', URLS.configDoAuth],
  ])('recusa %s', (_, metodo, url) => {
    expect(() => exigirOperacaoNaHomologacao(metodo, url)).toThrow('Operação recusada');
  });
});
