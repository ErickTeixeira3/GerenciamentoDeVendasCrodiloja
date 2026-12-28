import { describe, expect, it } from 'vitest';

import { ACOES_DECLARADAS } from '@app/modulos';
import { resolverPermissoes } from '@plataforma/acesso/acesso';
import { criarStoreDaSessao } from '@plataforma/ui/sessao/store';

import { podeVerAba, podeVerSecao } from './permissoesDeTela';

function estadoDe(
  admin: boolean,
  papelEmpresa: 'titular' | 'gerente' | null,
  lojas: Record<string, 'gerente' | 'vendedor'> = {},
) {
  return criarStoreDaSessao(
    { uid: 'u1', email: 'u1@teste.local' },
    { uid: 'u1', empresaId: 'crodiloja', lojaId: 'principal' },
    { admin, permissoes: resolverPermissoes(papelEmpresa, lojas) },
    ACOES_DECLARADAS,
  ).getState();
}

describe('permissoesDeTela (F8-T03)', () => {
  it('restringe seções e abas conforme a matriz de permissões do §5.5', () => {
    const admin = estadoDe(true, null);
    const titular = estadoDe(false, 'titular');
    const gerLoja = estadoDe(false, null, { principal: 'gerente' });
    const vendedor = estadoDe(false, null, { principal: 'vendedor' });

    expect(podeVerSecao({ soAdmin: true }, admin)).toBe(true);
    expect(podeVerSecao({ soAdmin: true }, titular)).toBe(false);

    const secaoPrecos = { acoesQualquer: ['regraPreco.editar', 'promocao.editar', 'pagamento.configurar'] };
    expect(podeVerSecao(secaoPrecos, titular)).toBe(true);
    expect(podeVerSecao(secaoPrecos, gerLoja)).toBe(true);
    expect(podeVerSecao(secaoPrecos, vendedor)).toBe(false);

    const abaPromocoes = { acoesQualquer: ['promocao.editar'] };
    expect(podeVerAba(abaPromocoes, titular)).toBe(true);
    expect(podeVerAba(abaPromocoes, gerLoja)).toBe(false);

    const abaOrigens = { acoesQualquer: ['regraPreco.editar'] };
    expect(podeVerAba(abaOrigens, gerLoja)).toBe(true);
    expect(podeVerAba(abaOrigens, vendedor)).toBe(false);
  });

  it('esconde a seção e a aba cujo recurso do plano está desligado, também para o admin (F14-T02.c, D-59)', () => {
    const comRecurso = (admin: boolean, recursos: Record<string, boolean>) =>
      criarStoreDaSessao(
        { uid: 'u1', email: 'u1@teste.local' },
        { uid: 'u1', empresaId: 'crodiloja', lojaId: 'principal' },
        { admin, permissoes: resolverPermissoes(admin ? null : 'titular', {}) },
        ACOES_DECLARADAS,
        recursos,
      ).getState();
    const secaoDeLotes = { requerRecurso: 'lotes', acoesQualquer: ['estoque.ajustar'] };
    expect(podeVerSecao(secaoDeLotes, comRecurso(false, { lotes: true }))).toBe(true);
    expect(podeVerSecao(secaoDeLotes, comRecurso(false, {}))).toBe(false);
    expect(podeVerSecao(secaoDeLotes, comRecurso(true, { lotes: false }))).toBe(false);
    expect(podeVerSecao({ soAdmin: true, requerRecurso: 'lotes' }, comRecurso(true, {}))).toBe(true);
    expect(podeVerAba({ requerRecurso: 'fotos' }, comRecurso(false, { fotos: true }))).toBe(true);
    expect(podeVerAba({ requerRecurso: 'fotos' }, comRecurso(false, {}))).toBe(false);
  });
});
