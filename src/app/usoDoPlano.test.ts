// O uso do plano na sessão (F14-T03.b; D-102): o listener do `Uso/atual` só com limite de cadastro e uma ação que cria
// um cadastro com limite; o uso chega ao store da sessão.
import { afterEach, describe, expect, it, vi } from 'vitest';

import { resolverPermissoes, type Ator } from '@plataforma/acesso/acesso';
import { PLANO_INTERNO, type Limites } from '@plataforma/assinatura/assinatura';
import { erroApp, type ErroApp } from '@plataforma/dominio/erros';
import { criarStoreDaSessao } from '@plataforma/ui/sessao/store';
import { ACOES_DECLARADAS } from './modulos';
import { ACOES_QUE_LEEM_O_USO, ouvirUsoDoPlano, type OuvirUso } from './usoDoPlano';

type Uso = Readonly<Record<string, unknown>> | null;
const CONTA = { uid: 'u1', email: 'u1@teste.local' };
const CONTEXTO = { uid: 'u1', empresaId: 'crodiloja', lojaId: 'principal' };
const ator = (papelEmpresa: 'titular' | 'gerente' | null, papelLoja?: 'gerente' | 'vendedor'): Ator => ({
  admin: false,
  permissoes: resolverPermissoes(papelEmpresa, papelLoja ? { principal: papelLoja } : {}),
});

function montar(quem: Ator, limites: Limites = { produtos: 10 }) {
  const sessao = criarStoreDaSessao(CONTA, CONTEXTO, quem, ACOES_DECLARADAS, {}, { limites });
  const parar = vi.fn<() => void>();
  let entregar: (uso: Uso) => void = () => undefined;
  let falhar: (erro: ErroApp) => void = () => undefined;
  const ouvir = vi.fn<OuvirUso>((aoMudar, aoFalhar) => {
    entregar = aoMudar;
    falhar = aoFalhar;
    return parar;
  });
  const cancelar = ouvirUsoDoPlano(sessao, ouvir);
  return { sessao, ouvir, parar, cancelar, entregar: (uso: Uso) => entregar(uso), falhar: (e: ErroApp) => falhar(e) };
}

afterEach(() => vi.restoreAllMocks());

describe('ouvirUsoDoPlano', () => {
  it('as ações que leem o uso existem no app', () => {
    expect(ACOES_QUE_LEEM_O_USO.filter((acao) => !ACOES_DECLARADAS.tem(acao))).toEqual([]);
  });

  it('sem limite de cadastro (plano interno, ou só o das vendas), não ouve nada', () => {
    expect(montar(ator('titular'), PLANO_INTERNO.limites).ouvir).not.toHaveBeenCalled();
    expect(montar(ator('titular'), { vendasMes: 100 }).ouvir).not.toHaveBeenCalled();
  });

  it('o vendedor, que não cria cadastro com limite, não ouve; titular, gerente da empresa e gerente da loja ouvem', () => {
    expect(montar(ator(null, 'vendedor')).ouvir).not.toHaveBeenCalled();
    expect(montar(ator('titular')).ouvir).toHaveBeenCalledOnce();
    expect(montar(ator('gerente')).ouvir).toHaveBeenCalledOnce();
    expect(montar(ator(null, 'gerente')).ouvir).toHaveBeenCalledOnce();
  });

  it('entrega o uso à sessão, vazio sem o documento; o cancelamento para o listener', () => {
    const m = montar(ator(null, 'gerente'));
    m.entregar({ membros: 4 });
    expect(m.sessao.getState().usoDoPlano).toEqual({ membros: 4 });
    m.entregar(null);
    expect(m.sessao.getState().usoDoPlano).toEqual({});
    m.cancelar();
    expect(m.parar).toHaveBeenCalledOnce();
  });

  it('numa falha, avisa no console e volta o uso para null', () => {
    const erro = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const m = montar(ator('titular'));
    m.entregar({ produtos: 2 });
    const causa = new Error('negado');
    m.falhar(erroApp('acesso.negado', { causa }));
    expect(m.sessao.getState().usoDoPlano).toBeNull();
    m.falhar(erroApp('acesso.negado'));
    expect(erro).toHaveBeenCalledWith('Erro ao escutar o uso do plano:', causa);
  });
});
