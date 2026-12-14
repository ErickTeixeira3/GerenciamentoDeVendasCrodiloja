// A seção Produtos (F5-T05.a; antes `ProdutosManager.jsx` 612-751; PROD-01 a PROD-03): o título, a barra de abas
// com as contagens e o botão da aba ativa, e o conteúdo dela. As abas vêm do registro (`AbaDef`): a lista, as
// categorias e as coleções são do catálogo; o estoque, do módulo de estoque (D-73). É a tela da seção `produtos`.
import { t } from '@plataforma/i18n/t';
import { useAbasDaSecao } from '@plataforma/ui/layout/abas';
import { ConteudoDaAba, LugarDaAcao } from '@plataforma/ui/layout/ProvedorDasAbas';
import css from './TelaDeProdutos.module.css';

export function TelaDeProdutos() {
  const { abas, ativa, irPara } = useAbasDaSecao();
  return (
    <div className={css.tela}>
      <div className={css.topo}>
        <h1 className={css.titulo}>{t('catalogo.secao.titulo')}</h1>
        <p className={css.subtitulo}>{t('catalogo.secao.subtitulo')}</p>
      </div>

      <div className={css.barra}>
        <div className={css.abas}>
          {abas.map(({ sub, rotulo, icone: Icone, contagem }) => (
            <button
              key={sub}
              type="button"
              aria-pressed={sub === ativa}
              onClick={() => irPara(sub)}
              className={`${css.aba} ${sub === ativa ? css.ativa : ''} ${Icone ? css.comIcone : ''}`}
            >
              {Icone && <Icone size={14} />} {contagem === undefined ? rotulo : `${rotulo} (${contagem})`}
            </button>
          ))}
        </div>
        <LugarDaAcao className={css.acao} />
      </div>

      <ConteudoDaAba />
    </div>
  );
}
