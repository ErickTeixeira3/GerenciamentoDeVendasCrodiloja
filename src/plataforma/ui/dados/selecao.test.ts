import { describe, expect, it } from 'vitest';

import { criarSelecaoValidada, selecaoConferida } from './selecao';
import { criarStoreDeColecao } from './storeDeColecao';
import { criarArmazenamentoDaSessao, migrarChaveAntiga } from '../../aplicacao/armazenamentoLocal';
import { criarArmazenamentoEmMemoria } from '../../infra/adaptadores';

const SESSAO = { uid: 'u1', empresaId: 'e1', lojaId: 'l1' };
const CHAVE = 'origens:u1:e1:l1:atual';
const PRIMEIRA = { area: 'origens', nome: 'atual', substituto: (l: readonly { id: string }[]) => l[0]?.id ?? '' };
/** Vazio é "nada escolhido" (o depósito em "todos", F13-T03): vale e é o substituto. */
const NENHUM = { substituto: () => '' };
const carregada = (...ids: string[]) => ({ carregada: true, valor: ids.map((id) => ({ id })), erro: null });

function montar(guardado?: string) {
  const base = criarArmazenamentoEmMemoria();
  if (guardado !== undefined) base.gravar(CHAVE, JSON.stringify(guardado));
  const lista = criarStoreDeColecao<readonly { id: string }[]>([]);
  const selecao = criarSelecaoValidada(criarArmazenamentoDaSessao(base, SESSAO), lista, PRIMEIRA);
  return { base, lista, selecao };
}

describe('selecaoConferida', () => {
  it('enquanto a lista carrega, vale o que está guardado', () => {
    expect(selecaoConferida('x', { carregada: false, valor: [], erro: null }, PRIMEIRA)).toBeNull();
  });
  it('um id da lista, ou nada escolhido com substituto vazio, continua; um que sumiu cai no substituto', () => {
    expect(selecaoConferida('b', carregada('a', 'b'), PRIMEIRA)).toBeNull();
    expect(selecaoConferida('', carregada('a'), NENHUM)).toBeNull();
    expect(selecaoConferida('x', carregada('a', 'b'), PRIMEIRA)).toBe('a');
    expect(selecaoConferida('', carregada('a'), PRIMEIRA)).toBe('a');
    expect(selecaoConferida('x', carregada('a'), NENHUM)).toBe('');
    expect(selecaoConferida('', carregada(), PRIMEIRA)).toBeNull();
    expect(selecaoConferida('x', carregada(), PRIMEIRA)).toBe('');
  });
});

describe('seleção validada (M15, A5)', () => {
  it('começa com o guardado e o mantém enquanto a lista carrega', () => {
    const { selecao } = montar('b');
    expect(selecao.getState().valor).toBe('b');
  });

  it('sem nada guardado, cai na 1ª quando a lista chega e guarda; criar outra depois não troca (A5)', () => {
    const { base, lista, selecao } = montar();
    expect(selecao.getState().valor).toBe('');
    lista.receber([{ id: 'b' }, { id: 'c' }]);
    expect(selecao.getState().valor).toBe('b');
    expect(base.ler(CHAVE)).toBe('"b"');
    lista.receber([{ id: 'a' }, { id: 'b' }, { id: 'c' }]);
    expect(selecao.getState().valor).toBe('b');
  });

  it('um id guardado que não existe mais cai na 1ª (M15); sem nenhuma, nada fica em uso e o aparelho guarda (R-0117)', () => {
    const { base, lista, selecao } = montar('excluida');
    lista.receber([{ id: 'a' }]);
    expect(selecao.getState().valor).toBe('a');
    lista.receber([]);
    expect(selecao.getState().valor).toBe('');
    expect(base.ler(CHAVE)).not.toBeNull();
    lista.receber([{ id: 'b' }, { id: 'a' }]);
    expect(selecao.getState().valor).toBe('a');
  });

  it('1ª abertura sem rede: a lista vazia do cache não apaga a escolha guardada (R-0117)', () => {
    const { lista, selecao } = montar('b');
    lista.receber([]);
    expect(selecao.getState().valor).toBe('');
    lista.receber([{ id: 'a' }, { id: 'b' }]);
    expect(selecao.getState().valor).toBe('b');
  });

  it('escolher guarda no aparelho; a lista já carregada é conferida na criação', () => {
    const base = criarArmazenamentoEmMemoria();
    base.gravar(CHAVE, '"nada"');
    const lista = criarStoreDeColecao<readonly { id: string }[]>([]);
    lista.receber([{ id: 'a' }, { id: 'b' }]);
    const selecao = criarSelecaoValidada(criarArmazenamentoDaSessao(base, SESSAO), lista, PRIMEIRA);
    expect(selecao.getState().valor).toBe('a');
    selecao.escolher('b');
    expect(base.ler(CHAVE)).toBe('"b"');
  });
});

describe('migrarChaveAntiga', () => {
  it('passa a chave antiga para a da sessão uma vez e a apaga', () => {
    const base = criarArmazenamentoEmMemoria();
    base.gravar('crodiloja_event_id', 'abc');
    expect(migrarChaveAntiga(base, 'crodiloja_event_id', SESSAO, PRIMEIRA)).toBe(true);
    expect(base.ler(CHAVE)).toBe('"abc"');
    expect(base.ler('crodiloja_event_id')).toBeNull();
    expect(migrarChaveAntiga(base, 'crodiloja_event_id', SESSAO, PRIMEIRA)).toBe(false);
  });

  it('não sobrescreve a chave da sessão que já existe, mas apaga a antiga', () => {
    const base = criarArmazenamentoEmMemoria();
    base.gravar(CHAVE, '"nova"');
    base.gravar('crodiloja_event_id', 'velha');
    expect(migrarChaveAntiga(base, 'crodiloja_event_id', SESSAO, PRIMEIRA)).toBe(false);
    expect(base.ler(CHAVE)).toBe('"nova"');
    expect(base.ler('crodiloja_event_id')).toBeNull();
  });
});
