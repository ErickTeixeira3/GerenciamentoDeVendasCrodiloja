// @vitest-environment jsdom
// Os alertas da sessão (F14-T02.c; D-61, D-103): as fontes montadas rodam sobre as coleções quando a configuração as
// liga, e a faixa de avisos do shell as mostra pelo nível. Sem fonte, nada é lido.
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { criarFontesDeAlerta, type Alerta } from '@plataforma/alertas/alertas';

import { observarAlertas, type AlertasDaSessao, type ContextoDosAlertas } from './alertasDaSessao';
import { criarColecoesDaSessao } from './colecoesDaSessao';
import { BannersDoShell } from './layout/BannersDoShell';

type Configuracao = Readonly<Record<string, unknown>> | null;

/** Uma fonte de teste: avisa os produtos ativos acima de um número, lido da própria configuração. */
const fonteDeTeste = () =>
  criarFontesDeAlerta<ContextoDosAlertas>()
    .registrar('muitosProdutos', {
      requerRecurso: 'avisos',
      avaliar: ({ hoje, configuracao, colecoes }) => {
        const limite = (configuracao['muitosProdutos'] as { acimaDe: number }).acimaDe;
        const ativos = colecoes.produtos.filter((p) => !p.excluido).length;
        return ativos > limite ? [{ nivel: 'atencao', mensagem: `${ativos} produtos em ${hoje}` }] : [];
      },
    })
    .congelar();

function montar(fontes = fonteDeTeste(), recursos: readonly string[] = ['avisos']) {
  let enviar: (c: Configuracao) => void = () => undefined;
  const ouvirConfiguracao = vi.fn<AlertasDaSessao['ouvirConfiguracao']>((aoMudar) => {
    enviar = aoMudar;
    return () => undefined;
  });
  const alertas: AlertasDaSessao = {
    fontes,
    ouvirConfiguracao,
    hoje: () => '2026-12-28',
    temRecurso: (r) => recursos.includes(r),
  };
  const colecoes = criarColecoesDaSessao();
  const recebidos: (readonly Alerta[])[] = [];
  const parar = observarAlertas(alertas, colecoes, (a) => recebidos.push(a), vi.fn());
  return { colecoes, recebidos, parar, ouvirConfiguracao, configurar: (c: Configuracao) => enviar(c) };
}

const produto = (id: string) => ({ id, excluido: false }) as never;

describe('alertas da sessão (F14-T02.c; D-61, D-103)', () => {
  it('sem fonte registrada, não lê a configuração nem avalia nada', () => {
    const { ouvirConfiguracao, recebidos } = montar(criarFontesDeAlerta<ContextoDosAlertas>().congelar());
    expect(ouvirConfiguracao).not.toHaveBeenCalled();
    expect(recebidos).toEqual([]);
  });

  it('a fonte ligada na configuração avalia as coleções da sessão e avisa só quando a lista muda', () => {
    const { colecoes, recebidos, configurar, parar } = montar();
    colecoes.produtos.receber([produto('a'), produto('b')]);
    expect(recebidos).toEqual([]);
    configurar({ muitosProdutos: { ativo: true, acimaDe: 1 }, atualizadoEm: { segundos: 1 } });
    expect(recebidos).toEqual([[{ fonte: 'muitosProdutos', nivel: 'atencao', mensagem: '2 produtos em 2026-12-28' }]]);
    colecoes.categorias.receber([]);
    expect(recebidos).toHaveLength(1);
    colecoes.produtos.receber([produto('a')]);
    expect(recebidos.at(-1)).toEqual([]);
    parar();
    colecoes.produtos.receber([produto('a'), produto('b'), produto('c')]);
    expect(recebidos).toHaveLength(2);
  });

  it('desligada, ou sem o recurso do plano, a fonte não avalia', () => {
    const desligada = montar();
    desligada.colecoes.produtos.receber([produto('a'), produto('b')]);
    desligada.configurar({ muitosProdutos: { ativo: false, acimaDe: 1 } });
    desligada.configurar(null);
    expect(desligada.recebidos).toEqual([]);
    const semRecurso = montar(fonteDeTeste(), []);
    semRecurso.colecoes.produtos.receber([produto('a'), produto('b')]);
    semRecurso.configurar({ muitosProdutos: { ativo: true, acimaDe: 1 } });
    expect(semRecurso.recebidos).toEqual([]);
  });

  it('a faixa de avisos do shell mostra os alertas pelo nível', () => {
    render(
      <BannersDoShell
        avisosDaSituacao={[]}
        alertas={[
          { fonte: 'a', nivel: 'info', mensagem: 'informação' },
          { fonte: 'b', nivel: 'critico', mensagem: 'crítico', entidadeId: 'p1' },
        ]}
        atualizacaoDisponivel={false}
        aoAtualizarPwa={vi.fn<() => void>()}
        relogioDesajustado={false}
        rejeitadasCount={0}
        aoRestaurarRejeitada={vi.fn<() => void>()}
        aoDispensarRejeitada={vi.fn<() => void>()}
      />,
    );
    expect(screen.getByText('informação').tagName).toBe('OUTPUT');
    expect(screen.getByRole('alert')).toHaveTextContent('crítico');
  });
});
