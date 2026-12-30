// A sessão acompanha a situação da empresa e da loja (F15-T05.d, AF-66; D-83, SHELL-35), e os nomes da escolha da loja
// (AF-70; SHELL-30).
import { afterEach, describe, expect, it, vi } from 'vitest';

import { criarEntradaNaLoja } from './entradaNaLoja';
import { ACOES_DECLARADAS } from '@app/modulos';
import { SEM_PERMISSOES } from '@plataforma/acesso/acesso';
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { erroApp, sucesso } from '@plataforma/dominio/erros';
import { criarRelogioManual } from '@plataforma/infra/adaptadores';
import type { DadosDaSessao } from '@plataforma/infra/fonteDeDados';
import type { Leitor } from '@plataforma/infra/leitura';
import { criarParticipacoesEmMemoria } from '@plataforma/infra/participacoes/memoria';
import { criarStoreDaSessao } from '@plataforma/ui/sessao/store';

const LOJA = { empresaId: 'crodiloja', lojaId: 'principal' };
const CONTEXTO = { uid: 'u1', ...LOJA };
const empresa = (mudancas: Dados = {}): Dados => ({
  nome: 'Crodiloja',
  formatoDosDados: 2,
  situacao: 'ativa',
  situacaoLojas: { principal: 'ativa' },
  ...mudancas,
});

/** A entrada com um leitor de empresas que o teste comanda. */
function preparar(admin = false, docs: Readonly<Record<string, Dados | null>> = {}) {
  let emitir: (dados: Dados | null) => void = () => undefined;
  let falhar: (erro: unknown) => void = () => undefined;
  const parar = vi.fn<() => void>();
  const ouvirDocumento = vi.fn<Leitor['ouvirDocumento']>((_alvo, aoMudar, aoFalhar) => {
    emitir = aoMudar;
    falhar = aoFalhar as (erro: unknown) => void;
    return parar;
  });
  const lerDocumento = vi.fn<Leitor['lerDocumento']>(async ({ id }) => {
    const lido = docs[id ?? ''];
    if (lido === undefined) throw erroApp('rede.indisponivel');
    return lido;
  });
  const entrada = criarEntradaNaLoja<null>({
    participacoes: criarParticipacoesEmMemoria({}),
    leitorGlobal: { lerDocumento, ouvirDocumento, lerDoCache: async () => null },
    abrirDados: ({ empresaId }) =>
      ({
        leitor: { lerDocumento: async ({ id }: { id: string }) => docs[`${empresaId}/${id}`] ?? null },
      }) as unknown as DadosDaSessao,
    relogio: criarRelogioManual(new Date('2026-12-30T12:00:00Z')),
    usuario: { salvarUltimoContexto: () => Promise.resolve(sucesso(undefined)) },
    acessoRegistrado: () => false,
    chaves: { empresas: 'global/Empresas', lojas: 'empresa/Lojas' },
    abrirSessao: () => null,
  });
  const sessao = criarStoreDaSessao(
    { uid: 'u1', email: 'u1@teste.local' },
    CONTEXTO,
    { admin, permissoes: SEM_PERMISSOES },
    ACOES_DECLARADAS,
  );
  const perdeu = vi.fn<() => void>();
  const desligar = entrada.acompanharSituacao({ contexto: CONTEXTO, sessao }, perdeu);
  const agora = () => {
    const { soLeitura, avisos } = sessao.getState();
    return { soLeitura, avisos };
  };
  return {
    entrada,
    sessao,
    perdeu,
    parar,
    desligar,
    agora,
    ouvirDocumento,
    lerDocumento,
    emitir: (d: Dados | null) => emitir(d),
    falhar: (erro: unknown) => falhar(erro),
  };
}

afterEach(() => vi.restoreAllMocks());

describe('acompanharSituacao (F15-T05.d, AF-66)', () => {
  it('ouve a empresa da sessão; suspensa, a sessão aberta fica em só leitura; reativada, volta', () => {
    const { ouvirDocumento, emitir, agora, perdeu } = preparar();
    expect(ouvirDocumento.mock.calls[0]?.[0]).toEqual({ colecao: 'global/Empresas', id: 'crodiloja' });
    emitir(empresa({ situacao: 'suspensa' }));
    expect(agora()).toEqual({ soLeitura: true, avisos: ['empresa.suspensa'] });
    emitir(empresa());
    expect(agora()).toEqual({ soLeitura: false, avisos: [] });
    emitir(empresa({ situacaoLojas: { principal: 'encerrada' } }));
    expect(agora()).toEqual({ soLeitura: true, avisos: ['loja.encerrada'] });
    expect(perdeu).not.toHaveBeenCalled();
  });

  it('a mesma situação, a empresa sem o documento e a escuta que falha não mudam nada', () => {
    const noConsole = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { sessao, emitir, falhar, perdeu } = preparar();
    const mudou = vi.fn<() => void>();
    sessao.subscribe(mudou);
    emitir(empresa({ nome: 'Outro nome' }));
    emitir(null);
    falhar(erroApp('acesso.negado'));
    expect(mudou).not.toHaveBeenCalled();
    expect(perdeu).not.toHaveBeenCalled();
    expect(noConsole).toHaveBeenCalledOnce();
  });

  it.each([
    ['empresa encerrada', { situacao: 'encerrada' }],
    ['formato que o app não abre', { formatoDosDados: 99 }],
  ])('%s: para de ouvir e avisa uma vez', (_nome, mudancas) => {
    const { emitir, perdeu, parar } = preparar();
    emitir(empresa(mudancas));
    emitir(empresa(mudancas));
    expect(perdeu).toHaveBeenCalledOnce();
    expect(parar).toHaveBeenCalledOnce();
  });

  it('o admin da plataforma vê o aviso, sem perder a escrita', () => {
    const { emitir, agora } = preparar(true);
    emitir(empresa({ situacao: 'suspensa' }));
    expect(agora()).toEqual({ soLeitura: false, avisos: ['empresa.suspensa'] });
  });

  it('desligar para a escuta, e um aviso atrasado é ignorado', () => {
    const { emitir, desligar, parar, agora } = preparar();
    desligar();
    emitir(empresa({ situacao: 'suspensa' }));
    expect(parar).toHaveBeenCalledOnce();
    expect(agora().soLeitura).toBe(false);
  });
});

describe('nomesDasLojas (F15-T05.d, AF-70)', () => {
  it('traz os nomes da empresa e da loja, lendo cada empresa uma vez; o que não deu para ler fica com o id', async () => {
    const { entrada, lerDocumento } = preparar(false, {
      crodiloja: empresa(),
      'crodiloja/principal': { nome: 'Loja da Praça' },
      'crodiloja/filial': { nome: ' ' },
    });
    const lojas = [LOJA, { empresaId: 'crodiloja', lojaId: 'filial' }, { empresaId: 'e2', lojaId: 'l1' }];
    expect(await entrada.nomesDasLojas(lojas)).toEqual([
      { ...LOJA, nomeDaEmpresa: 'Crodiloja', nomeDaLoja: 'Loja da Praça' },
      { empresaId: 'crodiloja', lojaId: 'filial', nomeDaEmpresa: 'Crodiloja', nomeDaLoja: 'filial' },
      { empresaId: 'e2', lojaId: 'l1', nomeDaEmpresa: 'e2', nomeDaLoja: 'l1' },
    ]);
    expect(lerDocumento).toHaveBeenCalledTimes(2);
  });
});
