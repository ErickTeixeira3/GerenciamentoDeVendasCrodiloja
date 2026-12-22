// A sessão acompanha o membro (F12-T04, AF-18): troca de papel muda o ator sem trocar a sessão; desativação,
// exclusão lógica ou perda da loja tiram a conta da loja, uma vez só.
import { describe, expect, it, vi } from 'vitest';

import { ACOES_DECLARADAS } from '@app/modulos';
import { resolverPermissoes, type PapelDaEmpresa, type PapelDaLoja } from '@plataforma/acesso/acesso';
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { criarStoreDaSessao, podeNaSessao } from '@plataforma/ui/sessao/store';

import { acompanharMembro, type SessaoAcompanhada } from './acompanharMembro';

const membro = (papelEmpresa: PapelDaEmpresa | null, lojas: Record<string, PapelDaLoja>, extra: Dados = {}) => ({
  uid: 'u1',
  papelEmpresa,
  lojas,
  permissoes: resolverPermissoes(papelEmpresa, lojas),
  ativo: true,
  ...extra,
});

function preparar(admin = false, inicial = membro(null, { principal: 'vendedor' }), sincrono: Dados | null = null) {
  let emitir: (dados: Dados | null) => void = () => undefined;
  const parar = vi.fn<() => void>();
  const ouvirDocumento = vi.fn<SessaoAcompanhada['dados']['leitor']['ouvirDocumento']>((_alvo, aoMudar) => {
    emitir = aoMudar;
    if (sincrono) aoMudar(sincrono);
    return parar;
  });
  const sessao: SessaoAcompanhada = {
    contexto: { uid: 'u1', empresaId: 'crodiloja', lojaId: 'principal' },
    sessao: criarStoreDaSessao(
      { uid: 'u1', email: 'u1@teste.local' },
      { uid: 'u1', empresaId: 'crodiloja', lojaId: 'principal' },
      { admin, permissoes: inicial.permissoes },
      ACOES_DECLARADAS,
    ),
    dados: { leitor: { ouvirDocumento } },
  };
  const perdeu = vi.fn<() => void>();
  const desligar = acompanharMembro(sessao, perdeu);
  const pode = (acao: string) => podeNaSessao(acao)(sessao.sessao.getState());
  return { sessao, emitir: (d: Dados | null) => emitir(d), parar, perdeu, desligar, ouvirDocumento, pode };
}

describe('acompanharMembro (F12-T04)', () => {
  it('ouve o próprio membro da conta, na coleção de membros', () => {
    const { ouvirDocumento } = preparar();
    expect(ouvirDocumento).toHaveBeenCalledOnce();
    expect(ouvirDocumento.mock.calls[0]?.[0]).toMatchObject({ colecao: 'empresa/Membros', id: 'u1' });
  });

  it('troca de papel: o ator muda sem trocar a sessão, e as ações acompanham', () => {
    const { sessao, emitir, perdeu, pode } = preparar();
    const atualizar = vi.spyOn(sessao.sessao.getState(), 'atualizarAtor');
    expect(pode('venda.registrar')).toBe(true);
    expect(pode('regraPreco.editar')).toBe(false);

    // O mesmo membro (primeiro aviso da escuta): nada muda.
    emitir(membro(null, { principal: 'vendedor' }));
    expect(atualizar).not.toHaveBeenCalled();

    emitir(membro(null, { principal: 'gerente' }));
    expect(pode('regraPreco.editar')).toBe(true);
    emitir(membro('titular', {}));
    expect(pode('equipe.gerirEmpresa')).toBe(true);
    emitir(membro(null, { principal: 'vendedor' }));
    expect(pode('regraPreco.editar')).toBe(false);
    expect(pode('venda.registrar')).toBe(true);
    expect(perdeu).not.toHaveBeenCalled();
  });

  it('desativação: sai da loja uma vez só e para de ouvir; avisos depois disso não mudam nada', () => {
    const { sessao, emitir, perdeu, parar, pode } = preparar();
    emitir(membro(null, { principal: 'vendedor' }, { ativo: false }));
    expect(perdeu).toHaveBeenCalledOnce();
    expect(parar).toHaveBeenCalledOnce();
    emitir(membro(null, { principal: 'gerente' }));
    emitir(membro(null, { principal: 'gerente' }, { ativo: false }));
    expect(perdeu).toHaveBeenCalledOnce();
    expect(pode('regraPreco.editar')).toBe(false);
    expect(sessao.sessao.getState().ator.permissoes).toEqual(resolverPermissoes(null, { principal: 'vendedor' }));
  });

  it('exclusão lógica e perda do papel nesta loja também tiram a conta da loja', () => {
    const excluido = preparar();
    excluido.emitir(membro(null, { principal: 'vendedor' }, { excluido: true }));
    expect(excluido.perdeu).toHaveBeenCalledOnce();

    const outraLoja = preparar();
    outraLoja.emitir(membro(null, { filial: 'vendedor' }));
    expect(outraLoja.perdeu).toHaveBeenCalledOnce();
  });

  it('sem o documento (cache sem ele, fora da rede): nada muda', () => {
    const { emitir, perdeu, parar, pode } = preparar();
    emitir(null);
    expect(perdeu).not.toHaveBeenCalled();
    expect(parar).not.toHaveBeenCalled();
    expect(pode('venda.registrar')).toBe(true);
  });

  it('desativação no primeiro aviso, ainda dentro da escuta: também para de ouvir', () => {
    const { perdeu, parar } = preparar(false, membro(null, { principal: 'vendedor' }), {
      ...membro(null, { principal: 'vendedor' }),
      ativo: false,
    });
    expect(perdeu).toHaveBeenCalledOnce();
    expect(parar).toHaveBeenCalledOnce();
  });

  it('o admin da plataforma não é acompanhado', () => {
    const { ouvirDocumento, desligar } = preparar(true);
    expect(ouvirDocumento).not.toHaveBeenCalled();
    expect(() => desligar()).not.toThrow();
  });

  it('desligar para a escuta, e um aviso atrasado é ignorado', () => {
    const { emitir, perdeu, parar, desligar } = preparar();
    desligar();
    expect(parar).toHaveBeenCalledOnce();
    emitir(membro(null, { principal: 'vendedor' }, { ativo: false }));
    expect(perdeu).not.toHaveBeenCalled();
  });
});
