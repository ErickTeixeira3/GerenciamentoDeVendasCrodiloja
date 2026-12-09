// Slots de interface (F2-T14; D-73; plano §4.8). O módulo que desenha a tela declara os slots; os módulos de cima põem
// componentes neles, sem editar a tela. Aqui só o mecanismo, sem React: o tipo do componente vem de quem usa
// (`plataforma/ui`, na F4). Hoje nenhum slot tem contribuição: o estoque no card do produto entra na F7-T08 e os KPIs
// dos resumos no histórico, na F9-T02.
import type { ExigeRecurso } from './registro';

export interface Contribuicao<C> extends ExigeRecurso {
  readonly id: string;
  /** Menor aparece antes; empate segue a ordem de registro. */
  readonly ordem: number;
  readonly componente: C;
}

export interface PontosDeSlot<C> {
  readonly nome: string;
  readonly slots: readonly string[];
  contribuir(slot: string, contribuicao: Contribuicao<C>): PontosDeSlot<C>;
  /** As contribuições do slot, em ordem; recurso desligado fica de fora. */
  doSlot(slot: string, temRecurso?: (recurso: string) => boolean): Contribuicao<C>[];
  congelar(): PontosDeSlot<C>;
}

/** Slots declarados pelo dono da tela. Contribuir num slot não declarado, ou repetir um id no slot, é erro. */
export function criarPontosDeSlot<C>(nome: string, slots: readonly string[]): PontosDeSlot<C> {
  const contribuicoes = new Map<string, Contribuicao<C>[]>(slots.map((s) => [s, []]));
  let congelado = false;
  const pontos: PontosDeSlot<C> = {
    nome,
    slots: [...slots],
    contribuir(slot, contribuicao) {
      if (congelado) throw new Error(`Slots ${nome}: congelados`);
      const lista = contribuicoes.get(slot);
      if (!lista) throw new Error(`Slots ${nome}: "${slot}" não declarado`);
      if (lista.some((c) => c.id === contribuicao.id)) {
        throw new Error(`Slots ${nome}: "${contribuicao.id}" repetido em "${slot}"`);
      }
      lista.push(contribuicao);
      return pontos;
    },
    doSlot(slot, temRecurso = () => true) {
      return [...(contribuicoes.get(slot) ?? [])]
        .filter((c) => c.requerRecurso === undefined || temRecurso(c.requerRecurso))
        .sort((a, b) => a.ordem - b.ordem);
    },
    congelar() {
      congelado = true;
      return pontos;
    },
  };
  return pontos;
}
