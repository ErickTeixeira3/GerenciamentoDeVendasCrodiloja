// O aviso de reposição (E-27; preparado na F14-T06): uma fonte de alerta, registrada como uma extensão a registraria,
// lê o estoque mínimo dos depósitos (`Depositos/{id}.estoqueMinimo`, schemaVersao 3) e os saldos da sessão e avisa a
// variante abaixo do mínimo. Ela liga pelo `Configuracoes/alertas.estoqueMinimo.ativo` (schemaVersao 3), o mesmo
// mecanismo da validade (E-13). Nada disso existe no app: o teste só prova que o encaixe basta.
import { describe, expect, it, vi } from 'vitest';

import { observarAlertas, type AlertasDaSessao, type ContextoDosAlertas } from '@app/alertasDaSessao';
import { criarColecoesDaSessao } from '@app/colecoesDaSessao';
import type { Deposito } from '@modulos/estoque/publico/dominio';
import { criarFontesDeAlerta, type Alerta, type FonteDeAlerta } from '@plataforma/alertas/alertas';

const FONTE_DO_ESTOQUE_MINIMO: FonteDeAlerta<ContextoDosAlertas> = {
  avaliar: ({ colecoes }) =>
    colecoes.depositos
      .filter((deposito) => !deposito.excluido)
      .flatMap((deposito) =>
        Object.entries(deposito.estoqueMinimo ?? {}).flatMap(([varianteId, minimo]) => {
          const saldo = colecoes.saldos[deposito.id]?.[varianteId] ?? 0;
          return saldo < minimo
            ? [
                {
                  nivel: 'atencao' as const,
                  mensagem: `${deposito.nome}: ${saldo} de ${minimo}`,
                  entidadeId: varianteId,
                },
              ]
            : [];
        }),
      ),
};

const deposito = (id: string, extra: Partial<Deposito> = {}): Deposito => ({
  id,
  nome: id === 'dep-1' ? 'Loja' : 'Fundos',
  descricao: '',
  padrao: id === 'dep-1',
  excluido: false,
  ...extra,
});

describe('E-27: aviso de estoque mínimo pelo encaixe das fontes de alerta (F14-T06)', () => {
  it('avisa a variante abaixo do mínimo só com a fonte ligada na configuração, e acompanha os saldos', () => {
    const colecoes = criarColecoesDaSessao();
    let configurar: (configuracao: Readonly<Record<string, unknown>> | null) => void = () => undefined;
    const alertas: AlertasDaSessao = {
      fontes: criarFontesDeAlerta<ContextoDosAlertas>().registrar('estoqueMinimo', FONTE_DO_ESTOQUE_MINIMO),
      ouvirConfiguracao: (aoMudar) => {
        configurar = aoMudar;
        return () => undefined;
      },
      hoje: () => '2026-12-29',
      temRecurso: () => true,
    };
    const recebidos: (readonly Alerta[])[] = [];
    const aoFalhar = vi.fn<Parameters<typeof observarAlertas>[3]>();
    const parar = observarAlertas(alertas, colecoes, (lista) => recebidos.push(lista), aoFalhar);

    // O depósito da versão 2 (sem o campo) e o excluído não avisam.
    colecoes.depositos.receber([
      deposito('dep-1', { estoqueMinimo: { v1: 5, v2: 2 } }),
      deposito('dep-2'),
      deposito('dep-3', { excluido: true, estoqueMinimo: { v1: 9 } }),
    ]);
    colecoes.saldos.receber({ 'dep-1': { v1: 3, v2: 2 }, 'dep-2': { v1: 0 } });
    configurar({ schemaVersao: 3, validade: { ativo: false }, estoqueMinimo: { ativo: false } });
    expect(recebidos).toEqual([]);

    configurar({ schemaVersao: 3, validade: { ativo: false }, estoqueMinimo: { ativo: true } });
    const aviso = { fonte: 'estoqueMinimo', nivel: 'atencao', mensagem: 'Loja: 3 de 5', entidadeId: 'v1' };
    expect(recebidos).toEqual([[aviso]]);

    colecoes.saldos.receber({ 'dep-1': { v1: 5, v2: 2 } });
    expect(recebidos).toEqual([[aviso], []]);

    colecoes.saldos.receber({ 'dep-1': { v1: 0, v2: 2 } });
    configurar({ schemaVersao: 3, estoqueMinimo: { ativo: false } });
    expect(recebidos).toEqual([[aviso], [], [{ ...aviso, mensagem: 'Loja: 0 de 5' }], []]);
    expect(aoFalhar).not.toHaveBeenCalled();
    parar();
  });
});
