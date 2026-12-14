// "Organizar: Por Categoria | Por Coleção" (F5-T05.a): na lista e no estoque com o rótulo e os ícones; na reposição,
// compacto, sem os dois. Os botões continuam botões (`aria-pressed`), como os testes de caracterização os acham.
import { Layers, Tag } from 'lucide-react';

import { t } from '@plataforma/i18n/t';
import type { Eixo } from '../../dominio/catalogoV1';
import css from './FiltrosDeProdutos.module.css';

export function SeletorDeAgrupamento({
  valor,
  aoMudar,
  compacto = false,
}: {
  readonly valor: Eixo;
  readonly aoMudar: (eixo: Eixo) => void;
  readonly compacto?: boolean;
}) {
  const opcoes = [
    { eixo: 'categoria' as const, Icone: Tag, rotulo: t('catalogo.agrupar.categoria'), classe: css.porCategoria },
    { eixo: 'colecao' as const, Icone: Layers, rotulo: t('catalogo.agrupar.colecao'), classe: css.porColecao },
  ];
  const botoes = (
    <div className={compacto ? css.agruparCompacto : css.agrupar}>
      {opcoes.map(({ eixo, Icone, rotulo, classe }) => (
        <button
          key={eixo}
          type="button"
          aria-pressed={valor === eixo}
          onClick={() => aoMudar(eixo)}
          className={`${compacto ? css.opcaoCompacta : css.opcao} ${valor === eixo ? classe : ''}`}
        >
          {!compacto && <Icone size={13} aria-hidden="true" />} {rotulo}
        </button>
      ))}
    </div>
  );
  if (compacto) return botoes;
  return (
    <div className={css.organizar}>
      <span className={css.rotuloOrganizar}>{t('catalogo.agrupar.rotulo')}</span>
      {botoes}
    </div>
  );
}
