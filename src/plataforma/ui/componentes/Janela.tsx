// Janela (F15-T03; AF-37, D-106): o `Modal` com o visual que cada tela repetia: o fundo escuro, o painel e o cabeçalho
// (ícone, título, subtítulo e o "Fechar"). O título dá o nome ao diálogo, e o subtítulo, a descrição. A tela escreve o
// conteúdo e, em `classes`, só o que nela é diferente: os estilos daqui têm peso mínimo (`:where`), e os dela valem.
import { X } from 'lucide-react';
import { useId, type ReactNode, type RefObject } from 'react';

import { t } from '../../i18n/t';
import { classes as juntar } from './classes';
import css from './Janela.module.css';
import { Modal } from './Modal';

export type ParteDaJanela = 'fundo' | 'painel' | 'topo' | 'icone' | 'titulo' | 'subtitulo' | 'fechar';

export interface JanelaProps {
  readonly aberta?: boolean;
  readonly aoFechar: () => void;
  readonly titulo: ReactNode;
  readonly subtitulo?: ReactNode;
  readonly icone?: ReactNode;
  /** `faixa`: o cabeçalho de ponta a ponta, com outra cor e uma linha embaixo; o conteúdo cuida do próprio espaço. */
  readonly cabecalho?: 'simples' | 'faixa';
  readonly classes?: Partial<Readonly<Record<ParteDaJanela, string | undefined>>>;
  /** Enquanto uma gravação não termina, o "Fechar" pode ficar desligado. */
  readonly fecharDesligado?: boolean;
  /** `false` nos formulários que perderiam o que foi digitado: a janela só fecha pelos botões. */
  readonly fecharNoFundo?: boolean;
  readonly fecharNoEsc?: boolean;
  /** Quem recebe o foco ao abrir. Padrão: o 1º elemento focável, que é o "Fechar". */
  readonly focoInicial?: RefObject<HTMLElement | null>;
  readonly children: ReactNode;
}

const SEM_CLASSES: NonNullable<JanelaProps['classes']> = Object.freeze({});

export function Janela({
  aberta = true,
  aoFechar,
  titulo,
  subtitulo,
  icone,
  cabecalho = 'simples',
  classes = SEM_CLASSES,
  fecharDesligado = false,
  children,
  ...doModal
}: JanelaProps) {
  const id = useId();
  return (
    <Modal
      {...doModal}
      aberto={aberta}
      aoFechar={aoFechar}
      rotuloPor={`${id}-titulo`}
      descricaoPor={subtitulo ? `${id}-subtitulo` : undefined}
      classeDoFundo={juntar(css.fundo, classes.fundo)}
      classeDoPainel={juntar(css.painel, cabecalho === 'faixa' && css.comFaixa, classes.painel)}
    >
      <div className={juntar(css.topo, classes.topo)}>
        <div className={css.identificacao}>
          {icone && (
            <span className={juntar(css.icone, classes.icone)} aria-hidden="true">
              {icone}
            </span>
          )}
          <h2 id={`${id}-titulo`} className={juntar(css.titulo, classes.titulo)}>
            {titulo}
          </h2>
          {subtitulo && (
            <p id={`${id}-subtitulo`} className={juntar(css.subtitulo, classes.subtitulo)}>
              {subtitulo}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={aoFechar}
          disabled={fecharDesligado}
          className={juntar(css.fechar, classes.fechar)}
          aria-label={t('comum.fechar')}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      {children}
    </Modal>
  );
}
