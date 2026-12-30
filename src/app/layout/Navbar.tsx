// A barra do app (F4-T05.a; antes `src/components/Navbar.jsx`, sem mudança visível): logo, nome e versão (SHELL-27),
// o seletor de origem, as abas, o tema e o logout com confirmação (SHELL-15 a SHELL-19; desde a F4-T06.b, só sem envios pendentes). Desde a F4-T08.b as abas vêm
// das seções que os módulos declaram (`modulos.ui.ts`). Desde a F5-T02.d, com CSS Modules; a aba atual tem
// `aria-current="page"`. Desde a F15-T05.d, a conta com mais de uma loja tem "Trocar de loja" (AF-70).
import { LogOut, Moon, Store, Sun, WifiOff } from 'lucide-react';

import { classes } from '@plataforma/ui/componentes/classes';
import { confirmDialog } from '@plataforma/ui/confirmacao/confirmar';
import { SECOES_DECLARADAS } from '../modulos.ui';
import { useConexao } from '../providers/conexao';
import { useTema } from '../providers/tema';
import { sairComAviso } from '../sair';
import { SeletorOrigem } from './SeletorOrigem';
import css from './Navbar.module.css';
import type { ContaLogada } from '@plataforma/aplicacao/autenticacao';
import { MARCA } from '@plataforma/config/marca';
import { VERSAO_DO_APP } from '@plataforma/config/versao';
import { t } from '@plataforma/i18n/t';
import type { OrigemDaLista } from '@modulos/origens/publico/ui';

const TODAS_ABAS = SECOES_DECLARADAS.map((s) => ({ secao: s.id, rotulo: t(s.rotulo), Icone: s.icone }));

interface Props {
  /** O id da seção aberta (o trecho da URL). */
  readonly secaoAtual: string;
  readonly irParaSecao: (secao: string) => void;
  /** IDs das seções permitidas para o usuário atual (F8-T03); ausente = todas. */
  readonly secoesVisiveis?: readonly string[];
  /** As origens ativas da loja (as entidades, F13-T04). */
  readonly events: readonly OrigemDaLista[];
  readonly currentEventId: string;
  readonly setCurrentEventId: (id: string) => void;
  readonly onOpenNewEventModal: () => void;
  readonly user: ContaLogada | null;
  /** Leva à escolha da loja; ausente para a conta com uma loja só. */
  readonly trocarDeLoja?: (() => void) | undefined;
  readonly isHeaderHidden?: boolean;
  readonly pendentesCount?: number;
}

export function Navbar({
  secaoAtual,
  irParaSecao,
  secoesVisiveis,
  events,
  currentEventId,
  setCurrentEventId,
  onOpenNewEventModal,
  user,
  trocarDeLoja,
  isHeaderHidden = false,
  pendentesCount = 0,
}: Props) {
  const { tema: theme, alternar: toggleTheme } = useTema();
  const { online } = useConexao();
  const abas = secoesVisiveis ? TODAS_ABAS.filter((a) => secoesVisiveis.includes(a.secao)) : TODAS_ABAS;

  const handleLogout = async () => {
    const confirmed = await confirmDialog({
      title: t('shell.sair.confirmar.titulo'),
      message: t('shell.sair.confirmar.mensagem'),
      confirmText: t('shell.sair.confirmar.sim'),
      cancelText: t('shell.sair.confirmar.nao'),
      danger: true,
    });
    if (confirmed) {
      await sairComAviso();
    }
  };

  return (
    <header className={classes(css.barra, isHeaderHidden && css.escondida)}>
      {/* Logo e Nome da Loja */}
      <div className={css.marca}>
        <div className={css.logo}>
          <img src={MARCA.logo} alt={MARCA.nome} className={`crodiloja-logo ${css.imagem}`} />
        </div>
        <div>
          <div className={css.nome}>
            {MARCA.nome}
            <span className="versao-do-app versao-do-app--barra">{VERSAO_DO_APP}</span>
          </div>
        </div>
      </div>

      {/* Seletor da Origem Atual */}
      <SeletorOrigem
        origens={events}
        origemAtual={currentEventId}
        escolher={setCurrentEventId}
        abrirOrigens={onOpenNewEventModal}
      />

      {/* Navegação entre Abas e Ações */}
      <div className={css.acoes}>
        {(!online || pendentesCount > 0) && (
          <div className={css.selosSync}>
            {!online && (
              <output className={css.seloOffline}>
                <WifiOff size={13} aria-hidden="true" /> {t('shell.offline.semConexao')}
              </output>
            )}
            {pendentesCount > 0 && (
              <output className={css.seloPendente}>{t('shell.offline.pendentes', { n: pendentesCount })}</output>
            )}
          </div>
        )}
        <nav className={css.abas} aria-label={t('shell.nav.rotulo')}>
          {abas.map(({ secao, rotulo, Icone }) => (
            <button
              key={secao}
              type="button"
              aria-current={secaoAtual === secao ? 'page' : undefined}
              onClick={() => irParaSecao(secao)}
              className={css.aba}
            >
              <Icone size={16} aria-hidden="true" />
              <span>{rotulo}</span>
            </button>
          ))}
        </nav>

        {trocarDeLoja && (
          <button
            type="button"
            onClick={trocarDeLoja}
            title={t('shell.trocarDeLoja')}
            aria-label={t('shell.trocarDeLoja')}
            className={css.icone}
          >
            <Store size={17} aria-hidden="true" />
          </button>
        )}

        {/* Alternador de Tema Claro / Escuro */}
        <button
          type="button"
          onClick={toggleTheme}
          title={theme === 'dark' ? t('shell.tema.paraClaro') : t('shell.tema.paraEscuro')}
          aria-label={theme === 'dark' ? t('shell.tema.paraClaro') : t('shell.tema.paraEscuro')}
          className={classes(css.icone, css.tema)}
        >
          {theme === 'dark' ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
        </button>

        {user && (
          <button
            type="button"
            onClick={() => void handleLogout()}
            title={t('shell.sair.titulo', { email: String(user.email) })}
            aria-label={t('shell.sair.titulo', { email: String(user.email) })}
            className={css.icone}
          >
            <LogOut size={16} aria-hidden="true" />
          </button>
        )}
      </div>
    </header>
  );
}
