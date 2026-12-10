import { describe, expect, it } from 'vitest';

import { criarAvisos } from './toasts';

const relogio = () => {
  const agendados: { fazer: () => void; ms: number }[] = [];
  return { agendados, agendar: (fazer: () => void, ms: number) => void agendados.push({ fazer, ms }) };
};

describe('avisos (toasts, F4-T03.b)', () => {
  it('mostra em ordem e some depois da duração; duração 0 fica até fechar', () => {
    const r = relogio();
    const avisos = criarAvisos(r.agendar);
    let mudancas = 0;
    avisos.assinar(() => mudancas++);
    avisos.mostrar('salvo', 'success', 3500);
    avisos.mostrar('falha fixa', 'error', 0);
    expect(avisos.lista().map((a) => a.message)).toEqual(['salvo', 'falha fixa']);
    expect(r.agendados.map((a) => a.ms)).toEqual([3500]);
    r.agendados[0]!.fazer();
    expect(avisos.lista().map((a) => a.message)).toEqual(['falha fixa']);
    r.agendados[0]!.fazer();
    const fixa = avisos.lista()[0]!;
    avisos.remover(fixa.id);
    expect(avisos.lista()).toEqual([]);
    expect(mudancas).toBe(4);
  });

  it('sem ninguém assinando, o aviso se perde; o último a sair leva a lista', () => {
    const avisos = criarAvisos(() => {});
    avisos.mostrar('perdido', 'info', 1000);
    expect(avisos.lista()).toEqual([]);
    const sair = avisos.assinar(() => {});
    avisos.mostrar('visto', 'warning', 0);
    expect(avisos.lista()).toHaveLength(1);
    sair();
    expect(avisos.lista()).toEqual([]);
  });

  it('o agendador padrão usa o setTimeout', async () => {
    const avisos = criarAvisos();
    avisos.assinar(() => {});
    avisos.mostrar('rápido', 'info', 1);
    await new Promise((fim) => setTimeout(fim, 20));
    expect(avisos.lista()).toEqual([]);
  });
});
