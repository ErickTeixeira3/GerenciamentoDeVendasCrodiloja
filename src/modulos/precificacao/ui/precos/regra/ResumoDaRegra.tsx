// O resumo no rodapé do formulário da regra (F5-T06.b; antes `RegraPrecoModal.jsx` 1178-1203; REGRA-15): o que a regra
// já tem configurado, ou "Nenhuma alteração definida ainda.".
import { t } from '@plataforma/i18n/t';
import type { FormularioDaRegra } from './formularioDaRegra';
import css from './RegraFormModal.module.css';

interface Props {
  readonly formulario: FormularioDaRegra;
  readonly contagens: { readonly categorias: number; readonly colecoes: number; readonly produtos: number };
}

export function ResumoDaRegra({ formulario, contagens }: Props) {
  const { comissao, desconto } = formulario;
  const nada =
    !comissao.ligado && !desconto.ligado && !contagens.categorias && !contagens.colecoes && !contagens.produtos;
  return (
    <div className={css.resumo}>
      <span>{t('precos.regra.configuradas')}</span>
      {comissao.ligado && (
        <span className="badge">
          {t('precos.regra.resumoComissao', {
            valor: comissao.texto || '0',
            sufixo: comissao.tipo === 'pct' ? '%' : '',
          })}
        </span>
      )}
      {desconto.ligado && (
        <span className="badge">
          {t('precos.regra.resumoDesconto', {
            valor: desconto.texto || '0',
            sufixo: desconto.tipo === 'pct' ? '%' : '',
          })}
        </span>
      )}
      {contagens.categorias > 0 && (
        <span className="badge badge-primary">{t('precos.regra.resumoCategorias', { n: contagens.categorias })}</span>
      )}
      {contagens.colecoes > 0 && (
        <span className="badge badge-primary">{t('precos.regra.resumoColecoes', { n: contagens.colecoes })}</span>
      )}
      {contagens.produtos > 0 && (
        <span className="badge badge-primary">{t('precos.regra.resumoProdutos', { n: contagens.produtos })}</span>
      )}
      {nada && <span className={css.nada}>{t('precos.regra.nada')}</span>}
    </div>
  );
}
