import { describe, expect, it, vi } from 'vitest';

import { apagarDadosDaConta, chaveLocal, criarArmazenamentoDaSessao } from '../aplicacao/armazenamentoLocal';
import { SEM_CONTAGEM_DE_USO } from '../aplicacao/portas';
import { conferirVersao, incremento, LIMITE_DO_LOTE, conferirTamanhoDoLote } from '../aplicacao/unidadeDeTrabalho';
import {
  criarArmazenamentoDoNavegador,
  criarArmazenamentoEmMemoria,
  criarGeradorAleatorio,
  criarGeradorSequencial,
  criarRelogioManual,
  RELOGIO_DO_SISTEMA,
} from './adaptadores';

const SESSAO = { uid: 'u1', empresaId: 'crodiloja', lojaId: 'principal' };

describe('relógio e ids', () => {
  it('relógio do sistema e manual', () => {
    expect(RELOGIO_DO_SISTEMA.agora()).toBeInstanceOf(Date);
    const r = criarRelogioManual(new Date(1000));
    r.avancar(500);
    expect(r.agora()).toEqual(new Date(1500));
  });

  it('ids aleatórios: 20 caracteres alfanuméricos, descartando bytes que dariam viés', () => {
    const id = criarGeradorAleatorio().novoId();
    expect(id).toMatch(/^[A-Za-z0-9]{20}$/);
    let chamadas = 0;
    const alternado = vi.fn<(b: Uint8Array) => Uint8Array>((b) => b.fill(++chamadas === 1 ? 250 : 0));
    expect(criarGeradorAleatorio(alternado).novoId()).toBe('A'.repeat(20));
    expect(alternado).toHaveBeenCalledTimes(2);
  });

  it('ids sequenciais dos testes', () => {
    const g = criarGeradorSequencial('venda');
    expect([g.novoId(), g.novoId()]).toEqual(['venda-1', 'venda-2']);
    expect(criarGeradorSequencial().novoId()).toBe('id-1');
  });
});

describe('armazenamento no aparelho', () => {
  it('chaves com área, conta, empresa, loja e nome; parte vazia ou com ":" é erro', () => {
    expect(chaveLocal('pdv', SESSAO, 'carrinho')).toBe('pdv:u1:crodiloja:principal:carrinho');
    expect(() => chaveLocal('pdv', { ...SESSAO, uid: 'a:b' }, 'x')).toThrow('conta');
    expect(() => chaveLocal('', SESSAO, 'x')).toThrow('área');
  });

  it('a sessão lê só o que é dela e só o que passa na validação', () => {
    const base = criarArmazenamentoEmMemoria({ 'pdv:u1:crodiloja:principal:ruim': '{' });
    const sessao = criarArmazenamentoDaSessao(base, SESSAO);
    const outraConta = criarArmazenamentoDaSessao(base, { ...SESSAO, uid: 'u2' });
    const ehNumero = (v: unknown): v is number => typeof v === 'number';
    sessao.gravarJson('pdv', 'n', 3);
    expect(sessao.lerJson('pdv', 'n', ehNumero)).toBe(3);
    expect(outraConta.lerJson('pdv', 'n', ehNumero)).toBeNull();
    expect(sessao.lerJson('pdv', 'ruim', ehNumero)).toBeNull();
    sessao.gravarJson('pdv', 'texto', 'a');
    expect(sessao.lerJson('pdv', 'texto', ehNumero)).toBeNull();
    sessao.remover('pdv', 'n');
    expect(sessao.lerJson('pdv', 'n', ehNumero)).toBeNull();
  });

  it('apagar os dados de uma conta não toca nas outras nem nas chaves antigas', () => {
    const base = criarArmazenamentoEmMemoria({ crodiloja_theme: 'dark' });
    criarArmazenamentoDaSessao(base, SESSAO).gravarJson('pdv', 'a', 1);
    criarArmazenamentoDaSessao(base, { ...SESSAO, lojaId: 'filial' }).gravarJson('pdv', 'a', 1);
    criarArmazenamentoDaSessao(base, { ...SESSAO, uid: 'u2' }).gravarJson('pdv', 'a', 1);
    expect(apagarDadosDaConta(base, 'u1')).toBe(2);
    expect(base.chaves()).toEqual(['crodiloja_theme', 'pdv:u2:crodiloja:principal:a']);
  });

  it('localStorage: lê, grava, remove, lista e engole as falhas do navegador', () => {
    const mapa = new Map<string, string>();
    const storage = {
      getItem: (k: string) => mapa.get(k) ?? null,
      setItem: (k: string, v: string) => mapa.set(k, v),
      removeItem: (k: string) => mapa.delete(k),
      key: (i: number) => [...mapa.keys()][i] ?? null,
      get length() {
        return mapa.size;
      },
    } as unknown as Storage;
    const nav = criarArmazenamentoDoNavegador(storage);
    nav.gravar('a', '1');
    expect([nav.ler('a'), nav.chaves()]).toEqual(['1', ['a']]);
    nav.remover('a');
    expect(nav.ler('a')).toBeNull();

    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const quebrado = criarArmazenamentoDoNavegador({
      getItem: () => {
        throw new Error('bloqueado');
      },
      setItem: () => {
        throw new Error('cota');
      },
    } as unknown as Storage);
    expect(quebrado.ler('a')).toBeNull();
    quebrado.gravar('a', '1');
    expect(aviso).toHaveBeenCalledOnce();
  });
});

describe('regras comuns da porta', () => {
  it('versão: documento ausente, versão v1 ausente vale 0, conflito', () => {
    const alvo = { colecao: 'loja/Vendas', id: 'v1' };
    expect(conferirVersao(null, alvo, 0)).toMatchObject({ ok: false, erro: { codigo: 'documento.inexistente' } });
    expect(conferirVersao({}, alvo, 0)).toEqual({ ok: true, valor: {} });
    expect(conferirVersao({ versao: 2 }, alvo, 1)).toMatchObject({
      ok: false,
      erro: { codigo: 'concorrencia.conflito', detalhes: { versaoEsperada: 1, versaoAtual: 2 } },
    });
  });

  it('tamanho do lote, incremento inválido e contador de uso sem efeito', () => {
    expect(conferirTamanhoDoLote(LIMITE_DO_LOTE).ok).toBe(true);
    expect(conferirTamanhoDoLote(LIMITE_DO_LOTE + 1).ok).toBe(false);
    expect(() => incremento(Number.NaN)).toThrow('Incremento inválido');
    expect(
      SEM_CONTAGEM_DE_USO.contar({} as never, {
        recurso: 'vendasMes',
        quantidade: 1,
        em: new Date(),
        operacao: 'Venda-v1-1',
      }),
    ).toBeUndefined();
  });
});
