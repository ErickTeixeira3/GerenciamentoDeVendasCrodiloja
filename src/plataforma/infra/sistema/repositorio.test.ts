import { describe, expect, it, vi } from 'vitest';

import type { Dados } from '../../aplicacao/unidadeDeTrabalho';
import type { Leitor } from '../leitura';
import { criarRepositorioDoSistema, lerConfiguracaoDoSistema } from './repositorio';

describe('repositório do Sistema (F4-T03.d)', () => {
  it('lê a versão mínima só quando é um texto não vazio', () => {
    expect(lerConfiguracaoDoSistema({ versaoMinimaApp: ' 1.2.0 ' })).toEqual({ versaoMinimaApp: '1.2.0' });
    expect(lerConfiguracaoDoSistema({ versaoMinimaApp: '' })).toEqual({ versaoMinimaApp: null });
    expect(lerConfiguracaoDoSistema({ versaoMinimaApp: 3 })).toEqual({ versaoMinimaApp: null });
    expect(lerConfiguracaoDoSistema({})).toEqual({ versaoMinimaApp: null });
  });

  it('ouve o documento pela chave e id dados; sem documento, null; o erro passa adiante', () => {
    let entregar: (dados: Dados | null) => void = () => {};
    let falhar: (erro: never) => void = () => {};
    const cancelar = vi.fn<() => void>();
    const ouvirDocumento = vi.fn<Leitor['ouvirDocumento']>((_alvo, aoMudar, aoFalhar) => {
      entregar = aoMudar;
      falhar = aoFalhar as (erro: never) => void;
      return cancelar;
    });
    const leitor = { ouvirDocumento } as unknown as Leitor;
    const recebidos: unknown[] = [];
    const erros: unknown[] = [];
    const parar = criarRepositorioDoSistema(leitor, 'global/Sistema', 'app').ouvir(
      (c) => recebidos.push(c),
      (e) => erros.push(e),
    );
    expect(ouvirDocumento.mock.calls[0]?.[0]).toEqual({ colecao: 'global/Sistema', id: 'app' });
    entregar({ versaoMinimaApp: '2.0.0' });
    entregar(null);
    falhar('sem-permissao' as never);
    expect(recebidos).toEqual([{ versaoMinimaApp: '2.0.0' }, null]);
    expect(erros).toEqual(['sem-permissao']);
    parar();
    expect(cancelar).toHaveBeenCalledTimes(1);
  });
});
