// A barra do app (F4-T05.a; antes `src/components/Navbar.jsx`, sem mudança visível): logo, nome e versão (SHELL-27),
// o seletor de origem, as 4 abas, o tema e o logout com confirmação (SHELL-15 a SHELL-19).
import { LogOut, Moon, Package, Receipt, ShoppingCart, Sliders, Sun, type LucideIcon } from 'lucide-react';

import { confirmDialog } from '../../components/Common/ConfirmModal';
import { autenticacao } from '../composicao.firebase';
import { useTema } from '../providers/tema';
import { SeletorOrigem } from './SeletorOrigem';
import type { ContaLogada } from '@plataforma/aplicacao/autenticacao';
import { VERSAO_DO_APP } from '@plataforma/config/versao';
import type { ListaDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';

const ABAS: readonly { readonly aba: string; readonly rotulo: string; readonly Icone: LucideIcon }[] = [
  { aba: 'pdv', rotulo: 'PDV', Icone: ShoppingCart },
  { aba: 'vendas', rotulo: 'Vendas', Icone: Receipt },
  { aba: 'produtos', rotulo: 'Produtos', Icone: Package },
  { aba: 'regras', rotulo: 'Regras de Preço', Icone: Sliders },
];

interface Props {
  readonly activeTab: string;
  readonly setActiveTab: (aba: string) => void;
  readonly events: ListaDeTelaV1;
  readonly currentEventId: string;
  readonly setCurrentEventId: (id: string) => void;
  readonly onOpenNewEventModal: () => void;
  readonly user: ContaLogada | null;
  readonly isHeaderHidden?: boolean;
}

export function Navbar({
  activeTab,
  setActiveTab,
  events,
  currentEventId,
  setCurrentEventId,
  onOpenNewEventModal,
  user,
  isHeaderHidden = false,
}: Props) {
  const { tema: theme, alternar: toggleTheme } = useTema();

  const handleLogout = async () => {
    const confirmed = await confirmDialog({
      title: 'Sair do Sistema',
      message: 'Deseja realmente sair da sua conta?',
      confirmText: 'Sim, sair',
      cancelText: 'Cancelar',
      danger: true,
    });
    if (confirmed) {
      void autenticacao().sair();
    }
  };

  return (
    <header
      className={`app-navbar ${isHeaderHidden ? 'navbar-hidden' : ''}`}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: isHeaderHidden ? '0 18px' : '10px 18px',
        background: 'var(--bg-surface)',
        borderBottom: isHeaderHidden ? 'none' : '1px solid var(--border-subtle)',
        position: 'sticky',
        top: 0,
        zIndex: 40,
        gap: '10px',
        flexWrap: 'wrap',
        maxHeight: isHeaderHidden ? '0px' : '140px',
        opacity: isHeaderHidden ? 0 : 1,
        overflow: 'hidden',
        pointerEvents: isHeaderHidden ? 'none' : 'auto',
        transform: isHeaderHidden ? 'translateY(-100%)' : 'translateY(0)',
        transition: 'all 0.28s cubic-bezier(0.4, 0, 0.2, 1)',
      }}
    >
      {/* Logo e Nome da Loja */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div
          style={{
            width: '38px',
            height: '38px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--bg-surface-elevated)',
            border: '1px solid var(--border-strong)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '5px',
            boxShadow: 'var(--shadow-sm)',
            flexShrink: 0,
          }}
        >
          <img
            src="/logoCrodiloja.svg"
            alt="Crodiloja"
            className="crodiloja-logo"
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: '18px', color: 'var(--text-primary)' }}>
            Crodiloja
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
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <nav
          style={{
            display: 'flex',
            background: 'var(--bg-surface-elevated)',
            padding: '4px',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-strong)',
            gap: '4px',
          }}
        >
          {ABAS.map(({ aba, rotulo, Icone }) => (
            <button
              key={aba}
              onClick={() => setActiveTab(aba)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                borderRadius: 'var(--radius-sm)',
                fontSize: '13px',
                fontWeight: 600,
                background: activeTab === aba ? 'var(--primary)' : 'transparent',
                color: activeTab === aba ? '#fff' : 'var(--text-secondary)',
              }}
            >
              <Icone size={16} />
              <span>{rotulo}</span>
            </button>
          ))}
        </nav>

        {/* Alternador de Tema Claro / Escuro */}
        <button
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}
          style={{
            background: 'var(--bg-surface-elevated)',
            color: theme === 'dark' ? '#f59e0b' : 'var(--primary)',
            border: '1px solid var(--border-strong)',
            width: '38px',
            height: '38px',
            borderRadius: 'var(--radius-md)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
        </button>

        {user && (
          <button
            onClick={() => void handleLogout()}
            title={`Sair (${user.email})`}
            style={{
              background: 'var(--bg-surface-elevated)',
              color: 'var(--text-muted)',
              border: '1px solid var(--border-strong)',
              width: '38px',
              height: '38px',
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <LogOut size={16} />
          </button>
        )}
      </div>
    </header>
  );
}
