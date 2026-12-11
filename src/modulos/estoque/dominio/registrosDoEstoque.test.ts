import { describe, expect, it } from 'vitest';
import { conferirContrato } from '@plataforma/registros/registro';
import { criarInicializadores, documentosIniciais } from '@plataforma/registros/inicializadores';
import {
  criarTiposDeMovimentoV1,
  INICIALIZADOR_DO_ESTOQUE,
  quantidadeValidaParaMovimento,
  TIPOS_DE_MOVIMENTO,
  type TipoDeMovimento,
} from './registrosDoEstoque';
import { DADOS_DO_ESTOQUE } from '../modulo.dados';

const acaoExiste = (_: string, t: TipoDeMovimento) =>
  t.acao === null || Object.hasOwn(DADOS_DO_ESTOQUE.acoes ?? {}, t.acao) ? null : `ação desconhecida (${t.acao})`;

describe('registros do estoque (D-63, D-73)', () => {
  it('tipos de movimento do plano, cada um permitido por uma ação de plataforma/acesso', () => {
    expect(TIPOS_DE_MOVIMENTO.chaves()).toEqual([
      'AJUSTE',
      'DEFINICAO',
      'REPOSICAO',
      'TRANSFERENCIA',
      'INVENTARIO',
      'MIGRACAO',
    ]);
    expect(conferirContrato(TIPOS_DE_MOVIMENTO, [acaoExiste])).toEqual([]);
    const comPerda = criarTiposDeMovimentoV1().registrar('PERDA', { sinal: 'saida', exigeMotivo: true, acao: 'x' });
    expect(conferirContrato(comPerda, [acaoExiste])).toEqual(['PERDA: ação desconhecida (x)']);
  });

  it('a quantidade combina com o sinal do tipo', () => {
    const tipo = (sinal: TipoDeMovimento['sinal']): TipoDeMovimento => ({ sinal, exigeMotivo: false, acao: null });
    expect(quantidadeValidaParaMovimento(tipo('entrada'), 2)).toBe(true);
    expect(quantidadeValidaParaMovimento(tipo('entrada'), -2)).toBe(false);
    expect(quantidadeValidaParaMovimento(tipo('saida'), -1)).toBe(true);
    expect(quantidadeValidaParaMovimento(tipo('absoluto'), 0)).toBe(true);
    expect(quantidadeValidaParaMovimento(tipo('absoluto'), -1)).toBe(false);
    expect(quantidadeValidaParaMovimento(tipo('livre'), 0)).toBe(false);
    expect(quantidadeValidaParaMovimento(tipo('livre'), 1.5)).toBe(false);
  });

  it('empresa nova: depósito principal padrão e a configuração de estoque apontando para ele', () => {
    const inicializadores = criarInicializadores().registrar('estoque', INICIALIZADOR_DO_ESTOQUE);
    expect(documentosIniciais(inicializadores, 'empresa', { empresaId: 'e1' })).toEqual([
      {
        modulo: 'estoque',
        colecao: 'Depositos',
        id: 'principal',
        dados: { nome: 'Depósito Principal', descricao: 'Estoque central e geral de mercadorias', padrao: true },
      },
      { modulo: 'estoque', colecao: 'Configuracoes', id: 'estoque', dados: { depositoPadraoId: 'principal' } },
    ]);
    expect(documentosIniciais(inicializadores, 'loja', { empresaId: 'e1', lojaId: 'l1' })).toEqual([]);
  });
});
