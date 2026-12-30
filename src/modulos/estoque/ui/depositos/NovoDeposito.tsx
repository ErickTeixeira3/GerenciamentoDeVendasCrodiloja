// Criar depósito (F5-T05.e; antes `DepositosModal.jsx` 267-352): nome, descrição e "padrão" (o primeiro é sempre o
// padrão: a caixa fica marcada e travada).
import { Plus } from 'lucide-react';

import { t } from '@plataforma/i18n/t';
import { Field } from '@plataforma/ui/componentes/Field';
import { UsoDoPlano } from '@plataforma/ui/sessao/UsoDoPlano';
import { useLimitesDoCadastro } from '@plataforma/ui/sessao/useLimitesDoCadastro';
import type { GestaoDosDepositos } from './useDepositos';
import css from './DepositosModal.module.css';

export function NovoDeposito({
  gestao: g,
  primeiro,
}: {
  readonly gestao: GestaoDosDepositos;
  readonly primeiro: boolean;
}) {
  // O "N de M" do plano e, com limite, só com conexão (F14-T03.c; plano §4.6).
  const limites = useLimitesDoCadastro(['depositos']);
  return (
    <div className={css.novo}>
      <div className={css.tituloDaSecao}>
        <Plus size={16} className={css.corPrimaria} aria-hidden="true" />
        <h3 className={css.subtituloDaSecao}>{t('estoque.depositos.novo')}</h3>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void g.criar();
        }}
        className={css.formulario}
      >
        <div className={css.campos}>
          <Field rotulo={t('estoque.depositos.nome')} classeDoRotulo={css.rotulo}>
            {(campo) => (
              <input
                {...campo}
                type="text"
                required
                placeholder={t('estoque.depositos.nomeExemplo')}
                value={g.nome}
                onChange={(e) => g.setNome(e.target.value)}
                className={css.largo}
              />
            )}
          </Field>
          <Field rotulo={t('estoque.depositos.descricao')} classeDoRotulo={css.rotulo}>
            {(campo) => (
              <input
                {...campo}
                type="text"
                placeholder={t('estoque.depositos.descricaoExemplo')}
                value={g.descricao}
                onChange={(e) => g.setDescricao(e.target.value)}
                className={css.largo}
              />
            )}
          </Field>
        </div>
        <UsoDoPlano limites={limites} />
        <div className={css.rodapeDoFormulario}>
          <label className={css.padrao}>
            <input
              type="checkbox"
              checked={g.padrao || primeiro}
              disabled={primeiro}
              onChange={(e) => g.setPadrao(e.target.checked)}
              className={css.caixa}
            />
            <span>{t('estoque.depositos.definirPadrao')}</span>
          </label>
          <button type="submit" disabled={g.enviando || !limites.podeSalvar} className={css.cadastrar}>
            <Plus size={16} aria-hidden="true" /> {t('estoque.depositos.cadastrar')}
          </button>
        </div>
      </form>
    </div>
  );
}
