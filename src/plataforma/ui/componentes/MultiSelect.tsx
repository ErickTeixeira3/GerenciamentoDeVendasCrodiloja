// Seleção múltipla com busca (F5-T02.c; sai `Common/MultiSelectDropdown.jsx`, MAPA 4-325; COMUM-07 a COMUM-12). O
// gatilho abre um painel com caixas de marcar de verdade (`<input type="checkbox">`, num grupo com nome): o teclado e
// o leitor de tela funcionam sem roteiro próprio. O visual e as regras são os de hoje: nenhum marcado é "todos"
// (`rotuloDeTodos` limpa), "Marcar todas" ignora a busca, a busca só aparece com mais de 5 opções e continua ao fechar,
// e o clique fora fecha. Novos: o ESC fecha e devolve o foco ao gatilho, e o X de limpar é um botão (antes um `span`
// dentro do gatilho), sobreposto no mesmo lugar. As opções ficam no formato de hoje (`id`, `label`, `count`), que o
// domínio do catálogo já entrega (D-82).
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Check, ChevronDown, Search, X, type LucideIcon } from 'lucide-react';

import { t } from '../../i18n/t';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { classes } from './classes';
import css from './MultiSelect.module.css';

export interface OpcaoDeSelecao {
  readonly id: string;
  readonly label: string;
  readonly count?: number | undefined;
}

export interface MultiSelectProps {
  readonly opcoes: readonly OpcaoDeSelecao[];
  readonly selecionados: readonly string[];
  readonly aoMudar: (selecionados: string[]) => void;
  readonly icone?: LucideIcon | undefined;
  readonly corDoIcone?: string | undefined;
  readonly placeholder?: string;
  readonly rotuloDeTodos?: string;
  readonly singular?: string;
  readonly plural?: string;
  readonly larguraMinima?: string;
  readonly corDeDestaque?: string;
}

const LIMITE_SEM_BUSCA = 5;

export function MultiSelect({
  opcoes,
  selecionados,
  aoMudar,
  icone: Icone,
  corDoIcone,
  placeholder = t('comum.selecao.placeholder'),
  rotuloDeTodos = t('comum.selecao.todos'),
  singular = t('comum.selecao.item'),
  plural = t('comum.selecao.itens'),
  larguraMinima = '180px',
  corDeDestaque = 'var(--primary)',
}: MultiSelectProps) {
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState('');
  const raiz = useRef<HTMLDivElement>(null);
  const gatilho = useRef<HTMLButtonElement>(null);
  const campoDeBusca = useRef<HTMLInputElement>(null);
  const idDoPainel = useId();

  useEffect(() => {
    if (!aberto) return;
    campoDeBusca.current?.focus();
    const clicarFora = (evento: MouseEvent) => {
      if (raiz.current && !raiz.current.contains(evento.target as Node)) setAberto(false);
    };
    document.addEventListener('mousedown', clicarFora);
    return () => document.removeEventListener('mousedown', clicarFora);
  }, [aberto]);

  useEscapeKey(aberto, () => {
    setAberto(false);
    gatilho.current?.focus();
  });

  const filtradas = useMemo(() => {
    const termo = busca.toLowerCase().trim();
    return termo ? opcoes.filter((o) => o.label.toLowerCase().includes(termo)) : opcoes;
  }, [opcoes, busca]);

  const rotuloDoGatilho = useMemo(() => {
    if (selecionados.length === 0) return placeholder;
    if (selecionados.length === 1) return opcoes.find((o) => o.id === selecionados[0])?.label ?? `1 ${singular}`;
    return `${selecionados.length} ${plural}`;
  }, [selecionados, opcoes, placeholder, singular, plural]);

  const temSelecao = selecionados.length > 0;
  const todasMarcadas = opcoes.length > 0 && selecionados.length === opcoes.length;
  const alternar = (id: string) =>
    aoMudar(selecionados.includes(id) ? selecionados.filter((v) => v !== id) : [...selecionados, id]);
  const limpar = () => aoMudar([]);

  return (
    <div
      ref={raiz}
      className={css.raiz}
      style={
        {
          '--cor-destaque': corDeDestaque,
          '--cor-do-icone': corDoIcone,
          '--largura-minima': larguraMinima,
        } as CSSProperties
      }
    >
      <button
        ref={gatilho}
        type="button"
        aria-expanded={aberto}
        aria-controls={aberto ? idDoPainel : undefined}
        onClick={() => setAberto((anterior) => !anterior)}
        className={classes(css.gatilho, temSelecao && css.comSelecao)}
      >
        <span className={css.esquerda}>
          {Icone && <Icone size={14} className={css.icone} aria-hidden="true" />}
          <span className={css.texto}>{rotuloDoGatilho}</span>
          {selecionados.length > 1 && <span className={css.contagem}>{selecionados.length}</span>}
        </span>
        <span className={css.direita}>
          {temSelecao && <span className={css.lugarDoX} />}
          <ChevronDown size={14} className={classes(css.seta, aberto && css.girada)} aria-hidden="true" />
        </span>
      </button>
      {temSelecao && (
        <button type="button" className={css.limpar} title={t('comum.selecao.limpar')} onClick={limpar}>
          <X size={12} aria-hidden="true" />
        </button>
      )}

      {aberto && (
        <div id={idDoPainel} className={css.painel}>
          {opcoes.length > LIMITE_SEM_BUSCA && (
            <div className={css.busca}>
              <Search size={13} className={css.lupa} aria-hidden="true" />
              <input
                ref={campoDeBusca}
                type="text"
                placeholder={t('comum.selecao.buscar', { item: singular })}
                aria-label={t('comum.selecao.buscar', { item: singular })}
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className={css.campoDeBusca}
              />
              {busca && (
                <button
                  type="button"
                  className={css.limparBusca}
                  title={t('comum.busca.limpar')}
                  onClick={() => setBusca('')}
                >
                  <X size={12} aria-hidden="true" />
                </button>
              )}
            </div>
          )}

          <div className={css.acoes}>
            <button type="button" className={css.acao} onClick={limpar} disabled={!temSelecao}>
              {rotuloDeTodos}
            </button>
            <button
              type="button"
              className={css.acao}
              onClick={() => aoMudar(opcoes.map((o) => o.id))}
              disabled={todasMarcadas}
            >
              {t('comum.selecao.marcarTodas')}
            </button>
          </div>

          <fieldset className={css.lista} aria-label={placeholder}>
            {filtradas.length === 0 ? (
              <div className={css.nenhum}>{t('comum.selecao.nenhum')}</div>
            ) : (
              filtradas.map((opcao) => {
                const marcada = selecionados.includes(opcao.id);
                return (
                  <label key={opcao.id} className={classes(css.opcao, marcada && css.marcada)}>
                    <input
                      type="checkbox"
                      className={css.nativo}
                      checked={marcada}
                      onChange={() => alternar(opcao.id)}
                    />
                    <span className={css.caixa} aria-hidden="true">
                      {marcada && <Check size={11} strokeWidth={3} />}
                    </span>
                    <span className={css.nome}>{opcao.label}</span>
                    {opcao.count !== undefined && <span className={css.qtd}>{opcao.count}</span>}
                  </label>
                );
              })
            )}
          </fieldset>
        </div>
      )}
    </div>
  );
}
