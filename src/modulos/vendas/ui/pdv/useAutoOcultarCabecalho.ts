// O cabeçalho que se esconde ao rolar o catálogo do PDV (F5-T03.a; antes `PDVView.jsx` 113-227; SHELL-20, PDVCAT-12).
// Só no celular deitado: rolar para baixo (pela barra, pelo dedo ou pela roda) esconde a barra do app e a busca, e
// rolar para cima só os mostra de volta no topo da lista. Fora do celular deitado, qualquer rolagem os mostra (o
// `AppShell` também os mostra ao sair do celular deitado, desde a F5-T02.d). As decisões são funções puras; o hook
// só liga os eventos da lista.
import { useRef, type TouchEvent, type UIEvent, type WheelEvent } from 'react';

import { useCelularDeitado } from '@plataforma/ui/hooks/useMediaQuery';

/** Quanto conta como "no topo" e quanto a rolagem precisa andar para valer (px), como hoje. */
const TOPO = 5;
const PASSO = 5;
const DEDO_PARA_CIMA = -15;
const DEDO_PARA_BAIXO = 20;

/** O novo estado do cabeçalho (`oculto`), ou `null` para deixar como está. */
type Decisao = boolean | null;

/** Pela posição da lista: desceu mais que o passo, esconde; subiu até o topo, mostra. */
export function decidirPelaRolagem(topo: number, topoAnterior: number, oculto: boolean): Decisao {
  const diferenca = topo - topoAnterior;
  if (diferenca > PASSO) return oculto ? null : true;
  if (diferenca < -PASSO && topo <= TOPO && oculto) return false;
  return null;
}

/** Pelo dedo: subir o dedo (rolar para baixo) esconde na hora; descer o dedo só mostra no topo. */
export function decidirPeloDedo(deslocamento: number, topo: number, oculto: boolean): Decisao {
  if (deslocamento < DEDO_PARA_CIMA) return oculto ? null : true;
  if (deslocamento > DEDO_PARA_BAIXO && topo <= TOPO && oculto) return false;
  return null;
}

/** Pela roda do mouse: como a rolagem, com o sentido da roda. */
export function decidirPelaRoda(deltaY: number, topo: number, oculto: boolean): Decisao {
  if (deltaY > PASSO) return oculto ? null : true;
  if (deltaY < -PASSO && topo <= TOPO && oculto) return false;
  return null;
}

export interface EventosDaLista {
  readonly onScroll: (evento: UIEvent<HTMLElement>) => void;
  readonly onTouchStart: (evento: TouchEvent<HTMLElement>) => void;
  readonly onTouchMove: (evento: TouchEvent<HTMLElement>) => void;
  readonly onWheel: (evento: WheelEvent<HTMLElement>) => void;
}

export function useAutoOcultarCabecalho(oculto: boolean, definirOculto: (oculto: boolean) => void): EventosDaLista {
  const celularDeitado = useCelularDeitado();
  const topoAnterior = useRef(0);
  const inicioDoDedo = useRef(0);

  const aplicar = (decisao: Decisao) => {
    if (decisao !== null) definirOculto(decisao);
  };
  /** Fora do celular deitado, qualquer rolagem mostra o cabeçalho. */
  const foraDoCelular = (): boolean => {
    if (celularDeitado) return false;
    if (oculto) definirOculto(false);
    return true;
  };

  return {
    onScroll: (evento) => {
      if (foraDoCelular()) return;
      const topo = evento.currentTarget.scrollTop;
      aplicar(decidirPelaRolagem(topo, topoAnterior.current, oculto));
      topoAnterior.current = topo;
    },
    onTouchStart: (evento) => {
      inicioDoDedo.current = evento.touches[0]?.clientY ?? 0;
    },
    onTouchMove: (evento) => {
      if (foraDoCelular()) return;
      const deslocamento = (evento.touches[0]?.clientY ?? inicioDoDedo.current) - inicioDoDedo.current;
      aplicar(decidirPeloDedo(deslocamento, evento.currentTarget.scrollTop, oculto));
    },
    onWheel: (evento) => {
      if (foraDoCelular()) return;
      aplicar(decidirPelaRoda(evento.deltaY, evento.currentTarget.scrollTop, oculto));
    },
  };
}
