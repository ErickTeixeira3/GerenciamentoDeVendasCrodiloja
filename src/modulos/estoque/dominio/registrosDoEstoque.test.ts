import { describe, expect, it } from 'vitest';
import { temTexto } from '@plataforma/i18n/t';
import { valoresConhecidos } from '@plataforma/infra/esquemas/base';
import { conferirContrato } from '@plataforma/registros/registro';
import { TIPOS_DE_MOVIMENTO_V2 } from '../infra/esquemas';
import { criarTiposDeMovimentoV1, quantidadeValidaParaMovimento, type TipoDeMovimento } from './registrosDoEstoque';
import { DADOS_DO_ESTOQUE } from '../modulo.dados';

/** Os tipos do módulo, congelados como o app os monta (F14-T02.b). */
const TIPOS_DE_MOVIMENTO = criarTiposDeMovimentoV1().congelar();

const acaoExiste = (_: string, t: TipoDeMovimento) =>
  t.acao === null || Object.hasOwn(DADOS_DO_ESTOQUE.acoes ?? {}, t.acao) ? null : `ação desconhecida (${t.acao})`;

describe('registros do estoque (D-63, D-73)', () => {
  it('tipos de movimento do plano, cada um permitido por uma ação de plataforma/acesso', () => {
    expect(TIPOS_DE_MOVIMENTO.chaves()).toEqual([
      'AJUSTE',
      'DEFINICAO',
      'REPOSICAO',
      'TRANSFERENCIA_SAIDA',
      'TRANSFERENCIA_ENTRADA',
      'INVENTARIO',
      'MIGRACAO',
    ]);
    expect(conferirContrato(TIPOS_DE_MOVIMENTO, [acaoExiste])).toEqual([]);
    const comPerda = criarTiposDeMovimentoV1().registrar('PERDA', { sinal: 'saida', exigeMotivo: true, acao: 'x' });
    expect(conferirContrato(comPerda, [acaoExiste])).toEqual(['PERDA: ação desconhecida (x)']);
  });

  it('as chaves são os valores gravados em MovimentosEstoque, e cada uma tem nome na tela (AF-76)', () => {
    expect([...TIPOS_DE_MOVIMENTO.chaves()].sort()).toEqual(
      [...(valoresConhecidos(TIPOS_DE_MOVIMENTO_V2) ?? [])].sort(),
    );
    expect(TIPOS_DE_MOVIMENTO.chaves().filter((c) => !temTexto(`estoque.movimentos.tipo.${c}`))).toEqual([]);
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
});
