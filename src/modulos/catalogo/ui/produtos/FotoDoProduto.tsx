// A foto no formulário do produto (F5-T05.b; antes `ProdutosManager.jsx` 2734-2861): a miniatura (ampliada ao toque),
// o tamanho, "Trocar Foto" e "Remover"; sem foto, a área de adicionar, com o aviso durante a conversão.
import { UploadCloud } from 'lucide-react';
import type { ChangeEvent } from 'react';

import { t } from '@plataforma/i18n/t';
import { Spinner } from '@plataforma/ui/componentes/Spinner';
import type { FormularioDoProduto } from './useProdutoForm';
import css from './ProdutoFormModal.module.css';

export function FotoDoProduto({
  form,
  aoAmpliar,
}: {
  readonly form: FormularioDoProduto;
  readonly aoAmpliar: (foto: { url: string; nome: string }) => void;
}) {
  const escolher = (e: ChangeEvent<HTMLInputElement>) => {
    const arquivo = e.target.files?.[0];
    e.target.value = '';
    void form.escolherFoto(arquivo);
  };
  return (
    <div>
      <span className={css.rotulo}>{t('catalogo.form.foto')}</span>
      {form.foto ? (
        <div className={css.comFoto}>
          <button
            type="button"
            className={css.miniatura}
            title={t('catalogo.produto.verFoto')}
            onClick={() => aoAmpliar({ url: form.foto, nome: form.nome || t('catalogo.form.previa') })}
          >
            <img src={form.foto} alt={form.nome || t('catalogo.form.previa')} />
          </button>
          <div className={css.dadosDaFoto}>
            {form.tamanhoDaFoto && <div className={css.tamanho}>{form.tamanhoDaFoto}</div>}
            <div className={css.acoesDaFoto}>
              <label className={css.trocarFoto}>
                <span>{t('catalogo.form.trocarFoto')}</span>
                <input type="file" accept="image/*" onChange={escolher} className={css.arquivo} />
              </label>
              <span className={css.separador}>•</span>
              <button type="button" onClick={form.removerFoto} className={css.removerFoto}>
                {t('catalogo.form.removerFoto')}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <label className={`${css.semFoto} ${form.convertendo ? css.convertendo : ''}`}>
          <input type="file" accept="image/*" disabled={form.convertendo} onChange={escolher} className={css.arquivo} />
          {form.convertendo ? (
            <div className={css.carregando}>
              <Spinner tamanho={20} />
              <span>{t('catalogo.form.carregandoFoto')}</span>
            </div>
          ) : (
            <>
              <UploadCloud size={24} className={css.nuvem} aria-hidden="true" />
              <span className={css.adicionarFoto}>{t('catalogo.form.adicionarFoto')}</span>
            </>
          )}
        </label>
      )}
    </div>
  );
}
