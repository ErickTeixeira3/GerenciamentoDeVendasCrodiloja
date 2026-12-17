import { describe, expect, it } from 'vitest';

import { COLECAO_DE_USUARIOS } from '../../modulo.dados';
import { chaveDaColecao, criarRegistroDeColecoes } from '../../registros/colecoes';
import { criarFonteEmMemoria } from '../fonteDeDados';
import { criarBancoEmMemoria } from '../unidadeDeTrabalho/memoria';
import { criarRepositorioDeUsuario } from './repositorio';

const CHAVE = chaveDaColecao(COLECAO_DE_USUARIOS);

describe('criarRepositorioDeUsuario (F8-T13)', () => {
  it('cria e atualiza aceites preservando a versão e metadados', async () => {
    const agora = new Date('2026-12-17T14:00:00Z');
    const banco = criarBancoEmMemoria({ agora: () => agora });
    const fonte = criarFonteEmMemoria(banco, criarRegistroDeColecoes([COLECAO_DE_USUARIOS]));
    const repo = criarRepositorioDeUsuario(CHAVE, fonte.leitorGlobal(), fonte.unidadeGlobal());

    expect(await repo.lerPerfil('u1')).toEqual({ ok: true, valor: null });

    const r1 = await repo.salvarAceites('u1', [{ documento: 'termos_uso', versao: '1.0', em: agora }]);
    expect(r1.ok).toBe(true);

    const lido1 = await repo.lerPerfil('u1');
    expect(lido1.ok).toBe(true);
    const perfil1 = lido1.ok ? lido1.valor : null;
    expect(perfil1?.versao).toBe(1);
    expect(perfil1?.aceites).toHaveLength(1);

    const r2 = await repo.salvarAceites('u1', [
      { documento: 'termos_uso', versao: '1.0', em: agora },
      { documento: 'politica_privacidade', versao: '1.0', em: agora },
    ]);
    expect(r2.ok).toBe(true);

    const lido2 = await repo.lerPerfil('u1');
    expect(lido2.ok).toBe(true);
    const perfil2 = lido2.ok ? lido2.valor : null;
    expect(perfil2?.versao).toBe(2);
    expect(perfil2?.aceites).toHaveLength(2);
  });
});
