// Modal acessível (F5-T02.a; DoD-20; plano §4.2): portal no `body`, `<dialog open>` com `aria-modal`, foco preso no
// painel (Tab e Shift+Tab dão a volta), ESC empilhado (`useEscapeKey`: fecha só o de cima) e o foco devolvido a quem o
// tinha ao fechar. O visual é de quem usa: o fundo e o painel recebem as classes de cada tela, e o módulo de CSS daqui
// só posiciona o fundo.
import { useEffect, useRef, type MouseEvent, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';

import { useEscapeKey } from '../hooks/useEscapeKey';
import css from './Modal.module.css';

const FOCAVEIS =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface PropsDoModal {
  readonly aberto: boolean;
  /** Pedido de fechar: ESC e clique no fundo (com `fecharNoFundo`). */
  readonly aoFechar: () => void;
  /** O nome do diálogo: o texto (`rotulo`) ou o id de quem o escreve, como o título (`rotuloPor`). */
  readonly rotulo?: string | undefined;
  readonly rotuloPor?: string | undefined;
  /** O id do texto que descreve o diálogo. */
  readonly descricaoPor?: string | undefined;
  readonly classeDoFundo?: string | undefined;
  readonly classeDoPainel?: string | undefined;
  /** Padrão: `true`, como os modais de hoje. */
  readonly fecharNoFundo?: boolean;
  /** Padrão: `true`. Um formulário que perderia o que foi digitado pode não fechar no ESC (F5-T04.b, VENEDI-14). */
  readonly fecharNoEsc?: boolean;
  /** Quem recebe o foco ao abrir; padrão: o 1º elemento focável do painel. */
  readonly focoInicial?: RefObject<HTMLElement | null>;
  readonly children: ReactNode;
}

const focaveis = (painel: HTMLElement) => [...painel.querySelectorAll<HTMLElement>(FOCAVEIS)];

export function Modal(props: PropsDoModal) {
  const { aberto, aoFechar, fecharNoEsc = true } = props;
  useEscapeKey(aberto && fecharNoEsc, aoFechar);
  if (!aberto) return null;
  return createPortal(<PainelDoModal {...props} />, document.body);
}

function PainelDoModal({
  aoFechar,
  rotulo,
  rotuloPor,
  descricaoPor,
  classeDoFundo,
  classeDoPainel,
  fecharNoFundo = true,
  focoInicial,
  children,
}: PropsDoModal) {
  const painel = useRef<HTMLDialogElement>(null);

  // Foco ao abrir e devolução ao fechar.
  useEffect(() => {
    const anterior = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const alvo = focoInicial?.current ?? (painel.current ? focaveis(painel.current)[0] : null) ?? painel.current;
    alvo?.focus();
    return () => anterior?.focus();
  }, [focoInicial]);

  // Foco preso: Tab no último volta ao primeiro, e Shift+Tab no primeiro vai ao último.
  useEffect(() => {
    const elemento = painel.current;
    if (!elemento) return;
    const prenderFoco = (evento: KeyboardEvent) => {
      if (evento.key !== 'Tab') return;
      const lista = focaveis(elemento);
      const primeiro = lista[0];
      const ultimo = lista[lista.length - 1];
      if (!primeiro || !ultimo) {
        evento.preventDefault();
        return;
      }
      if (evento.shiftKey && document.activeElement === primeiro) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault();
        primeiro.focus();
      }
    };
    elemento.addEventListener('keydown', prenderFoco);
    return () => elemento.removeEventListener('keydown', prenderFoco);
  }, []);

  const clicarNoFundo = (evento: MouseEvent<HTMLDivElement>) => {
    if (fecharNoFundo && evento.target === evento.currentTarget) aoFechar();
  };

  return (
    <div role="presentation" className={[css.fundo, classeDoFundo].filter(Boolean).join(' ')} onClick={clicarNoFundo}>
      <dialog
        ref={painel}
        open
        aria-modal="true"
        aria-label={rotulo}
        aria-labelledby={rotuloPor}
        aria-describedby={descricaoPor}
        tabIndex={-1}
        className={classeDoPainel}
      >
        {children}
      </dialog>
    </div>
  );
}
