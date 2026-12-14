// O "Aplicar em" do formulário da promoção (F5-T06.c; antes `PromocaoModal.jsx` 258-410; REGRA-24 e REGRA-25): o tipo do alvo
// (trocar limpa a seleção, como hoje) e, fora de "Todo o Carrinho", a lista filtrável dos alvos, com "Marcar todos" e
// "Limpar".
import { Layers, Package, Search, Sparkles, Tag, type LucideIcon } from 'lucide-react';
import { useMemo, useState } from 'react';

import { t } from '@plataforma/i18n/t';
import { classes } from '@plataforma/ui/componentes/classes';
import { opcoesDoAlvo, type ListasDosAlvos } from '../promocoesDaTela';
import { alternarId, type TipoDoAlvo } from './formularioDaPromocao';
import css from './PromocaoFormModal.module.css';

const TIPOS: ReadonlyArray<{ readonly id: TipoDoAlvo; readonly rotulo: string; readonly Icone: LucideIcon }> = [
  { id: 'categoria', rotulo: 'promocoes.form.alvo.categoria', Icone: Tag },
  { id: 'colecao', rotulo: 'promocoes.form.alvo.colecao', Icone: Layers },
  { id: 'produto', rotulo: 'promocoes.form.alvo.produto', Icone: Package },
  { id: 'geral', rotulo: 'promocoes.form.alvo.geral', Icone: Sparkles },
];

interface Props {
  readonly tipoAlvo: TipoDoAlvo;
  readonly alvoIds: readonly string[];
  readonly listas: ListasDosAlvos;
  readonly aoTrocarTipo: (tipo: TipoDoAlvo) => void;
  readonly aoMudarAlvos: (ids: readonly string[]) => void;
}

const nomeDe = (o: { readonly [k: string]: unknown }) => (typeof o['nome'] === 'string' ? o['nome'] : '');

export function AlvosDaPromocao({ tipoAlvo, alvoIds, listas, aoTrocarTipo, aoMudarAlvos }: Props) {
  const [busca, setBusca] = useState('');
  const opcoes = useMemo(() => {
    const termo = busca.toLowerCase().trim();
    return opcoesDoAlvo(tipoAlvo, listas).filter((o) => nomeDe(o).toLowerCase().includes(termo));
  }, [tipoAlvo, listas, busca]);

  return (
    <>
      <div>
        <span className={css.rotulo} id="promocao-alvo">
          {t('promocoes.form.aplicarEm')}
        </span>
        <fieldset className={css.tipos} aria-labelledby="promocao-alvo">
          {TIPOS.map(({ id, rotulo, Icone }) => (
            <button
              key={id}
              type="button"
              className={css.tipo}
              aria-pressed={tipoAlvo === id}
              onClick={() => {
                aoTrocarTipo(id);
              }}
            >
              <Icone size={15} />
              <span>{t(rotulo)}</span>
            </button>
          ))}
        </fieldset>
      </div>

      {tipoAlvo !== 'geral' && (
        <div className={css.alvos}>
          <div className={css.topoDosAlvos}>
            <span className={css.selecionados}>{t('promocoes.form.selecionados', { n: alvoIds.length })}</span>
            <div className={css.marcar}>
              <button type="button" className={css.marcarTodos} onClick={() => aoMudarAlvos(opcoes.map((o) => o.id))}>
                {t('promocoes.form.marcarTodos')}
              </button>
              <button type="button" className={css.limpar} onClick={() => aoMudarAlvos([])}>
                {t('promocoes.form.limpar')}
              </button>
            </div>
          </div>
          <div className={css.busca}>
            <Search size={14} className={css.lupa} />
            <input
              type="text"
              className={css.campoDeBusca}
              aria-label={t('promocoes.form.filtrar')}
              placeholder={t('promocoes.form.filtrar')}
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>
          <div className={css.opcoes}>
            {opcoes.length === 0 ? (
              <div className={css.semOpcoes}>{t('promocoes.form.semOpcoes')}</div>
            ) : (
              opcoes.map((o) => {
                const marcado = alvoIds.includes(o.id);
                return (
                  <label key={o.id} className={classes(css.opcao, marcado && css.opcaoMarcada)}>
                    <input
                      type="checkbox"
                      className={css.caixaDaOpcao}
                      checked={marcado}
                      onChange={() => aoMudarAlvos(alternarId(alvoIds, o.id))}
                    />
                    <span>{nomeDe(o)}</span>
                  </label>
                );
              })
            )}
          </div>
        </div>
      )}
    </>
  );
}
