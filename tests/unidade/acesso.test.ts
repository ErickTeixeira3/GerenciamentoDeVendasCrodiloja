import { describe, expect, it } from 'vitest';
import { criarRegistro, type Registro } from '@plataforma/registros/registro';
import {
  ACOES_DA_PLATAFORMA,
  conferirAcoes,
  exigeSegundoFator as exigeSegundoFatorEm,
  GRUPOS,
  montarAcoes,
  pode as podeEm,
  resolverPermissoes,
  SEM_PERMISSOES,
  type AcaoDef,
  type Ator,
} from '@plataforma/acesso/acesso';
import { ACOES_DECLARADAS as ACOES } from '@app/modulos';

// Desde a F4-T08.c o registro das ações é montado em `app/modulos.ts` (plataforma + módulos); este teste saiu de
// `src/plataforma/acesso/` porque a plataforma não importa `app/`.
const pode = (ator: Ator, acao: string, loja?: string, acoes: Registro<AcaoDef> = ACOES) =>
  podeEm(ator, acao, loja, acoes);
const exigeSegundoFator = (acao: string, acoes: Registro<AcaoDef> = ACOES) => exigeSegundoFatorEm(acao, acoes);
const criarAcoesV1 = () => montarAcoes(ACOES_DA_PLATAFORMA);

// A matriz do plano §5.5 escrita como dado independente (não sai das tabelas de acesso.ts, para o teste não
// confirmar a si mesmo). Colunas: titular, gerente da empresa, gerente da loja (na própria loja), vendedor.
const S = true;
const N = false;
const MATRIZ: [string, boolean, boolean, boolean, boolean][] = [
  ['assinatura.ver', S, S, N, N],
  ['loja.criar', S, N, N, N],
  ['loja.encerrar', S, N, N, N],
  ['equipe.gerirEmpresa', S, N, N, N],
  ['equipe.gerirLojas', S, S, N, N],
  ['equipe.gerirVendedores', S, S, S, N],
  ['catalogo.editar', S, S, N, N],
  ['promocao.editar', S, S, N, N],
  ['deposito.editar', S, S, N, N],
  ['lote.editar', S, S, N, N],
  ['custo.ver', S, S, S, N],
  ['origem.editar', S, S, S, N],
  ['edicao.editar', S, S, S, N],
  ['regraPreco.editar', S, S, S, N],
  ['pagamento.configurar', S, S, S, N],
  ['loja.perfil', S, S, S, N],
  ['loja.tema', S, S, S, N],
  ['venda.registrar', S, S, S, S],
  ['venda.descontoManual', S, S, S, S],
  ['venda.desligarDesconto', S, S, S, S],
  ['venda.verHistorico', S, S, S, S],
  ['venda.editar', S, S, S, S],
  ['venda.cancelar', S, S, S, S],
  ['estoque.ajustar', S, S, S, S],
  ['estoque.definir', S, S, S, S],
  ['estoque.repor', S, S, S, S],
  ['estoque.transferir', S, S, S, S],
  ['estoque.configurar', S, S, S, N],
  ['auditoria.verEmpresa', S, S, N, N],
  ['auditoria.exportarEmpresa', S, S, N, N],
  ['auditoria.verLoja', S, S, S, N],
  ['auditoria.exportarLoja', S, S, S, N],
];

const membro = (papelEmpresa: 'titular' | 'gerente' | null, lojas: Record<string, 'gerente' | 'vendedor'>): Ator => ({
  admin: false,
  permissoes: resolverPermissoes(papelEmpresa, lojas),
});

describe('permissões por ação (D-47, D-57, D-71)', () => {
  const titular = membro('titular', {});
  const gerenteEmpresa = membro('gerente', { centro: 'vendedor' });
  const gerenteLoja = membro(null, { centro: 'gerente' });
  const vendedor = membro(null, { centro: 'vendedor' });

  it('a matriz do §5.5, na loja do membro', () => {
    const obtida = MATRIZ.map(([acao]) => [
      acao,
      pode(titular, acao, 'centro'),
      pode(gerenteEmpresa, acao, 'centro'),
      pode(gerenteLoja, acao, 'centro'),
      pode(vendedor, acao, 'centro'),
    ]);
    expect(obtida).toEqual(MATRIZ);
    expect([...ACOES.chaves()].sort()).toEqual(MATRIZ.map(([a]) => a).sort());
  });

  it('isolamento: papel de loja não vale em outra loja nem sem loja; papel da empresa vale em todas', () => {
    expect(pode(vendedor, 'venda.registrar', 'bairro')).toBe(false);
    expect(pode(vendedor, 'venda.registrar')).toBe(false);
    expect(pode(gerenteLoja, 'custo.ver', 'bairro')).toBe(false);
    expect(pode(gerenteEmpresa, 'custo.ver', 'bairro')).toBe(true);
    expect(pode(titular, 'assinatura.ver')).toBe(true);
    expect(pode({ admin: false, permissoes: SEM_PERMISSOES }, 'venda.registrar', 'centro')).toBe(false);
  });

  it('admin da plataforma pode tudo; ação desconhecida é negada', () => {
    expect(pode({ admin: true, permissoes: SEM_PERMISSOES }, 'loja.criar')).toBe(true);
    expect(pode(titular, 'acao.inexistente', 'centro')).toBe(false);
    const comGrupoQueSumiu = criarRegistro<AcaoDef>('teste').registrar('x', { grupo: 'nao.existe' });
    expect(pode(titular, 'x', 'centro', comGrupoQueSumiu)).toBe(false);
  });

  it('o membro guarda os grupos resolvidos, sem repetir na loja o que já tem na empresa', () => {
    expect(resolverPermissoes('gerente', { centro: 'vendedor' }).lojas).toEqual({ centro: [] });
    expect(resolverPermissoes(null, { centro: 'vendedor' })).toEqual({
      empresa: [],
      lojas: { centro: ['pdv.vender', 'desconto.manual', 'vendas.ver', 'vendas.alterar', 'estoque.movimentar'] },
    });
  });

  it('papel personalizado é só outro conjunto de grupos (E-19)', () => {
    const caixa: Ator = { admin: false, permissoes: { empresa: [], lojas: { centro: ['pdv.vender'] } } };
    expect(pode(caixa, 'venda.registrar', 'centro')).toBe(true);
    expect(pode(caixa, 'venda.cancelar', 'centro')).toBe(false);
  });

  it('segundo fator reservado (E-24) e contrato das ações', () => {
    expect(exigeSegundoFator('loja.criar')).toBe(false);
    const comFator = criarAcoesV1().registrar('empresa.excluir', { grupo: 'lojas.gerir', exigeSegundoFator: true });
    expect(exigeSegundoFator('empresa.excluir', comFator)).toBe(true);
    expect(conferirAcoes(ACOES)).toEqual([]);
    expect(conferirAcoes(criarAcoesV1().registrar('x', { grupo: 'y' }))).toEqual(['x: grupo desconhecido (y)']);
    expect(GRUPOS.congelado).toBe(true);
  });

  it('cada ação tem um dono só: id repetido entre a plataforma e um módulo é erro na montagem (F4-T08.c)', () => {
    expect(() => montarAcoes(ACOES_DA_PLATAFORMA, { 'loja.criar': { grupo: 'lojas.gerir' } })).toThrow('repetida');
    expect(ACOES.congelado).toBe(true);
    expect(Object.keys(ACOES_DA_PLATAFORMA)).toHaveLength(13);
  });
});
