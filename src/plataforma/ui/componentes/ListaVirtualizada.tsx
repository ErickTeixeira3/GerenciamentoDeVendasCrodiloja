// Lista virtualizada sob limiar (F9-T06): abaixo de 300 itens mantém exatamente o DOM normal; a partir disso,
// renderiza apenas a janela visível com overscan e espaçadores via propriedades customizadas (check:estilos).
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

import css from './ListaVirtualizada.module.css';

export const LIMITE_VIRTUALIZACAO = 300;
const OVERSCAN = 10;
const ALTURA_ESTIMADA_PADRAO = 72;
const ALTURA_VIEWPORT_PADRAO = 800;

interface Janela {
  readonly inicio: number;
  readonly fim: number;
}

export interface PropsDaListaVirtualizada<T> {
  readonly itens: readonly T[];
  readonly renderizarItem: (item: T, indice: number) => ReactNode;
  readonly alturaEstimada?: number | undefined;
  readonly className?: string | undefined;
}

function encontrarAncestralRolavel(elemento: HTMLElement): HTMLElement | null {
  let atual: HTMLElement | null = elemento;
  while (atual && atual !== document.body && atual !== document.documentElement) {
    const overflowY = getComputedStyle(atual).overflowY;
    if (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') {
      return atual;
    }
    atual = atual.parentElement;
  }
  return null;
}

function janelaInicial(totalItens: number, altura: number): Janela {
  const alturaViewport =
    typeof window !== 'undefined' && window.innerHeight > 0 ? window.innerHeight : ALTURA_VIEWPORT_PADRAO;
  const quantidadeVisivel = Math.max(1, Math.ceil(alturaViewport / altura));
  return { inicio: 0, fim: Math.min(totalItens, quantidadeVisivel + OVERSCAN) };
}

function calcularJanela(el: HTMLElement, totalItens: number, altura: number): Janela {
  const rolavel = encontrarAncestralRolavel(el);
  const rectEl = el.getBoundingClientRect();
  let topoVisivel: number;
  let alturaVisivel: number;

  if (rolavel) {
    if (rolavel === el) {
      topoVisivel = el.scrollTop;
    } else {
      const rectRolavel = rolavel.getBoundingClientRect();
      const semLayout = rectRolavel.top === 0 && rectRolavel.height === 0 && rectEl.top === 0 && rectEl.height === 0;
      topoVisivel = semLayout ? rolavel.scrollTop : Math.max(0, rectRolavel.top - rectEl.top);
    }
    alturaVisivel = rolavel.clientHeight > 0 ? rolavel.clientHeight : window.innerHeight || ALTURA_VIEWPORT_PADRAO;
  } else {
    const semLayout = rectEl.top === 0 && rectEl.height === 0;
    topoVisivel = semLayout ? Math.max(0, window.scrollY) : Math.max(0, -rectEl.top);
    alturaVisivel = window.innerHeight > 0 ? window.innerHeight : ALTURA_VIEWPORT_PADRAO;
  }

  const primeiroVisivel = Math.max(0, Math.floor(topoVisivel / altura));
  const quantidadeVisivel = Math.max(1, Math.ceil(alturaVisivel / altura));
  const inicio = Math.max(0, primeiroVisivel - OVERSCAN);
  const fim = Math.min(totalItens, primeiroVisivel + quantidadeVisivel + OVERSCAN);
  return { inicio, fim };
}

export function ListaVirtualizada<T>({
  itens,
  renderizarItem,
  alturaEstimada = ALTURA_ESTIMADA_PADRAO,
  className,
}: PropsDaListaVirtualizada<T>) {
  const altura = Math.max(1, alturaEstimada);
  const virtualizar = itens.length >= LIMITE_VIRTUALIZACAO;
  const containerRef = useRef<HTMLDivElement>(null);
  const [janela, setJanela] = useState<Janela>(() => janelaInicial(itens.length, altura));

  useEffect(() => {
    if (!virtualizar) return;
    const el = containerRef.current;
    if (!el) return;

    const atualizar = () => {
      const proxima = calcularJanela(el, itens.length, altura);
      setJanela((anterior) =>
        anterior.inicio === proxima.inicio && anterior.fim === proxima.fim ? anterior : proxima,
      );
    };

    atualizar();

    const rolavel = encontrarAncestralRolavel(el);
    const alvoScroll: EventTarget = rolavel ?? window;
    alvoScroll.addEventListener('scroll', atualizar, { passive: true });
    window.addEventListener('resize', atualizar, { passive: true });

    const observador = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(atualizar) : null;
    observador?.observe(el);
    if (rolavel && rolavel !== el) observador?.observe(rolavel);

    return () => {
      alvoScroll.removeEventListener('scroll', atualizar);
      window.removeEventListener('resize', atualizar);
      observador?.disconnect();
    };
  }, [virtualizar, itens.length, altura]);

  if (!virtualizar) {
    return (
      <div ref={containerRef} className={className}>
        {itens.map((item, indice) => renderizarItem(item, indice))}
      </div>
    );
  }

  const inicioSeguro = Math.min(janela.inicio, itens.length);
  const fimSeguro = Math.min(janela.fim, itens.length);
  const topo = inicioSeguro * altura;
  const base = Math.max(0, (itens.length - fimSeguro) * altura);

  return (
    <div
      ref={containerRef}
      className={className}
      style={{ '--altura-topo': `${topo}px`, '--altura-base': `${base}px` } as CSSProperties}
    >
      {topo > 0 && <div className={css.espacadorTopo} aria-hidden="true" />}
      {itens.slice(inicioSeguro, fimSeguro).map((item, idx) => renderizarItem(item, inicioSeguro + idx))}
      {base > 0 && <div className={css.espacadorBase} aria-hidden="true" />}
    </div>
  );
}
