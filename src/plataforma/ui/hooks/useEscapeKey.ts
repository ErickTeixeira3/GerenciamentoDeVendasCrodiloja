// ESC empilhado (F5-T02.a; DoD-20): com um modal aberto sobre outro, o ESC fecha só o de cima. Cada `useEscapeKey`
// ativo entra numa pilha, e um único ouvinte na janela chama só o último que entrou. Antes, cada modal ouvia a janela
// sozinho, e um ESC fechava todos os abertos.
import { useEffect, useRef } from 'react';

const pilha: (() => void)[] = [];

function aoTeclar(evento: KeyboardEvent) {
  if (evento.key !== 'Escape' || pilha.length === 0) return;
  evento.preventDefault();
  pilha[pilha.length - 1]?.();
}

/** Chama `aoEscapar` no ESC enquanto `ativo`, só se este for o último ativo a entrar na pilha. */
export function useEscapeKey(ativo: boolean, aoEscapar: () => void): void {
  const atual = useRef(aoEscapar);
  useEffect(() => {
    atual.current = aoEscapar;
  });

  useEffect(() => {
    if (!ativo) return;
    const chamar = () => atual.current();
    if (pilha.length === 0) window.addEventListener('keydown', aoTeclar);
    pilha.push(chamar);
    return () => {
      pilha.splice(pilha.lastIndexOf(chamar), 1);
      if (pilha.length === 0) window.removeEventListener('keydown', aoTeclar);
    };
  }, [ativo]);
}
