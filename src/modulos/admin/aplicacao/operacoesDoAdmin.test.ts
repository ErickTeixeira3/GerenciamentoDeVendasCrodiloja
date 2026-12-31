// Casos de uso do painel da plataforma (F15-T05.h; AF-75, DoD-15), com portas falsas: o que é recusado sem gravar e o que
// vai para a empresa e a auditoria. O adaptador, com o banco em memória, está em `tests/unidade/adminV2.test.ts`.
import { describe, expect, it, vi } from 'vitest';

import type { EntidadesV2 } from '@plataforma/aplicacao/documentosV2';
import { erroApp, falha, sucesso, type Result } from '@plataforma/dominio/erros';
import { AGORA_V2, criarContextoV2EmMemoria } from '../../../../tests/suporte/contextoV2';
import {
  alterarPlanoEmpresa,
  alterarSituacaoEmpresa,
  registrarAcessoDaPlataforma,
  salvarPlano,
  type DependenciasDoAdmin,
} from './operacoesDoAdmin';
import { PLANO_INTERNO, type PlanoCadastrado } from './planos';

const PLANO = { id: 'pro', nome: 'Pro', publico: true, limites: { lojas: 3 }, recursos: {}, testeDias: 14, ordem: 1 };
const DOCUMENTO = { nome: 'Cliente', versao: 4 };
const TESTE_ATE = new Date('2027-01-10T00:00:00Z');

function preparar(assinatura: { testeAte: Date | null } = { testeAte: null }) {
  const editar = vi.fn<EntidadesV2['editar']>(() => ({ id: 'e1', versao: 5, auditoriaId: 'Empresa-e1-5' }));
  const registrarAcesso = vi.fn<(escritas: unknown, motivo: string) => void>();
  const gravar = vi.fn<DependenciasDoAdmin['planos']['gravar']>(() => Promise.resolve(sucesso(2)));
  const deps: DependenciasDoAdmin = {
    relogio: { agora: () => AGORA_V2 },
    lerEmpresa: (id) =>
      Promise.resolve(sucesso(id === 'e1' ? ({ documento: DOCUMENTO, empresa: { assinatura } } as never) : null)),
    abrirEmpresa: () => ({
      unidadeDeTrabalho: criarContextoV2EmMemoria([]).ctx.unidadeDeTrabalho,
      empresas: { editar },
      registrarAcesso,
    }),
    planos: { ler: () => Promise.resolve(sucesso({ versao: 1 })), gravar },
  };
  return { deps, editar, registrarAcesso, gravar };
}
const semRede: Result<never> = falha(erroApp('rede.indisponivel'));
const invalido = falha(erroApp('dados.invalidos'));

describe('painel da plataforma: casos de uso (F15-T05.h)', () => {
  it('o plano é gravado limpo sobre o documento lido; sem id, ou sem conseguir ler, nada é gravado', async () => {
    const t = preparar();
    expect(await salvarPlano(t.deps, { ...PLANO, nome: ' Pro ' })).toMatchObject({
      ok: true,
      valor: { id: 'pro', nome: 'Pro', versao: 2, limites: { lojas: 3, produtos: null } },
    });
    expect(t.gravar).toHaveBeenCalledExactlyOnceWith('pro', expect.objectContaining({ nome: 'Pro' }), { versao: 1 });
    expect(await salvarPlano(t.deps, { ...PLANO, id: 'a/b' })).toEqual(invalido);
    const offline = { ...t.deps, planos: { ...t.deps.planos, ler: () => Promise.resolve(semRede) } };
    expect(await salvarPlano(offline, PLANO)).toEqual(semRede);
    expect(t.gravar).toHaveBeenCalledOnce();
    t.gravar.mockResolvedValueOnce(semRede);
    expect(await salvarPlano(t.deps, PLANO)).toEqual(semRede);
  });

  it('a situação muda sobre o documento lido, com o evento; a desconhecida e a empresa que não existe, não', async () => {
    const t = preparar();
    expect((await alterarSituacaoEmpresa(t.deps, 'e1', 'suspensa')).ok).toBe(true);
    expect(t.editar).toHaveBeenCalledExactlyOnceWith(
      expect.anything(),
      'e1',
      DOCUMENTO,
      { situacao: 'suspensa' },
      { acao: 'alterar_situacao', evento: 'SituacaoDaEmpresaAlterada', resumo: 'Situação alterada para suspensa' },
    );
    expect(await alterarSituacaoEmpresa(t.deps, 'e1', 'pausada' as never)).toEqual(invalido);
    expect(await alterarSituacaoEmpresa(t.deps, 'e2', 'ativa')).toEqual(falha(erroApp('documento.inexistente')));
    expect(t.editar).toHaveBeenCalledOnce();
  });

  it('trocar o plano copia os limites e mantém o teste em andamento (D-59)', async () => {
    const plano: PlanoCadastrado = { ...PLANO, limites: PLANO_INTERNO.limites, versao: 7 };
    const t = preparar({ testeAte: TESTE_ATE });
    expect((await alterarPlanoEmpresa(t.deps, 'e1', plano)).ok).toBe(true);
    const [, , , campos, autoria] = t.editar.mock.calls[0] ?? [];
    expect(campos).toMatchObject({ assinatura: { planoId: 'pro', planoVersao: 7, testeAte: TESTE_ATE } });
    expect(autoria).toMatchObject({ evento: 'PlanoDaEmpresaAlterado', resumo: 'Plano alterado para Pro' });
  });

  it('o acesso do admin exige um motivo de verdade (D-71)', async () => {
    const t = preparar();
    expect(await registrarAcessoDaPlataforma(t.deps, 'e1', ' x ')).toEqual(invalido);
    expect(t.registrarAcesso).not.toHaveBeenCalled();
    expect((await registrarAcessoDaPlataforma(t.deps, 'e1', ' Suporte #99 ')).ok).toBe(true);
    expect(t.registrarAcesso).toHaveBeenCalledExactlyOnceWith(expect.anything(), 'Suporte #99');
  });
});
