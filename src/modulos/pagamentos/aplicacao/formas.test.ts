// Caso de uso das formas de pagamento (F14-T07.c; AF-33, DoD-15), em memória: a loja sem o documento o cria com as
// formas habilitadas; depois, a habilitação gravada de cada forma fica como estava, e a forma nova entra habilitada.
import { describe, expect, it } from 'vitest';

import { criarEntidadesV2 } from '@plataforma/infra/repositorioBaseV2';
import { criarContextoV2EmMemoria, DA_EMPRESA, DA_LOJA, LOJA_V2 } from '../../../../tests/suporte/contextoV2';
import { pct, reais } from '../../../../tests/suporte/entidades';
import { DOCUMENTO_DAS_FORMAS, FORMAS_DE_PAGAMENTO } from '../colecoes';
import { formaHabilitada, salvarFormas, type DependenciasDasFormas } from './formas';

const LIGADA = (ajuste: ReturnType<typeof pct>) => ({ ativo: true, ajuste });
const DESLIGADA = { ativo: false, ajuste: pct(0) };

function preparar() {
  const tudo = criarContextoV2EmMemoria([DOCUMENTO_DAS_FORMAS]);
  const deps: DependenciasDasFormas = {
    unidadeDeTrabalho: tudo.ctx.unidadeDeTrabalho,
    formas: criarEntidadesV2(FORMAS_DE_PAGAMENTO, tudo.ctx, {
      entidade: 'FormasPagamento',
      versionada: true,
      lojaId: LOJA_V2,
      porDocumento: true,
    }),
    id: LOJA_V2,
  };
  const documento = () => tudo.banco.ler(`${DA_LOJA}/Configuracoes/formasPagamento`);
  return { ...tudo, deps, documento };
}

describe('formas de pagamento: caso de uso (F14-T07.c)', () => {
  it('a habilitação gravada: sem documento ou sem a forma, habilitada; `false` só quando gravado assim', () => {
    expect(formaHabilitada(null, 'pix')).toBe(true);
    expect(formaHabilitada({ metodos: {} }, 'pix')).toBe(true);
    expect(formaHabilitada({ metodos: { pix: { habilitado: false } } }, 'pix')).toBe(false);
    expect(formaHabilitada({ metodos: { pix: {} } }, 'pix')).toBe(true);
  });

  it('cria o documento na versão 1 e depois edita, mantendo a habilitação gravada de cada forma', async () => {
    const t = preparar();
    expect(await salvarFormas(t.deps, { pix: { taxa: LIGADA(pct(1)), desconto: DESLIGADA } })).toEqual({
      ok: true,
      valor: undefined,
    });
    expect(t.documento()).toMatchObject({
      versao: 1,
      metodos: {
        pix: {
          habilitado: true,
          taxa: { ativo: true, modo: 'percentual', bp: 100 },
          desconto: { ativo: false, modo: 'percentual', bp: 0 },
        },
      },
    });
    expect(t.banco.ler(`${DA_EMPRESA}/Auditoria/FormasPagamento-${LOJA_V2}-1`)).toMatchObject({ acao: 'criar' });

    t.banco.semear(`${DA_LOJA}/Configuracoes/formasPagamento`, {
      ...t.documento(),
      metodos: { pix: { habilitado: false } },
    });
    const config = {
      pix: { taxa: DESLIGADA, desconto: DESLIGADA },
      dinheiro: { taxa: DESLIGADA, desconto: LIGADA(reais(3)) },
    };
    expect(await salvarFormas(t.deps, config)).toMatchObject({ ok: true });
    expect(t.documento()).toMatchObject({
      versao: 2,
      metodos: {
        pix: { habilitado: false },
        dinheiro: { habilitado: true, desconto: { ativo: true, modo: 'valor', centavos: 300 } },
      },
    });
    expect(t.banco.ler(`${DA_EMPRESA}/Auditoria/FormasPagamento-${LOJA_V2}-2`)).toMatchObject({ acao: 'editar' });
  });
});
