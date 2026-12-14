// A seção Regras de Preço (F5-T06.a; antes o topo e as abas de `components/RegrasPreco/RegrasPrecoView.jsx`;
// REGRA-01, REGRA-02): o título, o botão da aba ativa (que a aba põe com `AcaoDaAba`) e a barra de abas. As abas são
// de módulos diferentes (origens: precificação; promoções; formas de pagamento), declaradas por cada um (`AbaDef`) e
// dadas pelo `app/`; a contagem vem do tamanho da coleção que a aba pede.
import { t } from '@plataforma/i18n/t';
import { useAbasDaSecao } from '@plataforma/ui/layout/abas';
import { ConteudoDaAba, LugarDaAcao } from '@plataforma/ui/layout/ProvedorDasAbas';
import css from './TelaDePrecos.module.css';

export function TelaDePrecos() {
  const { abas, ativa, irPara } = useAbasDaSecao();
  return (
    <div className={css.pagina}>
      <div className={css.topo}>
        <h1 className={css.titulo}>{t('precos.titulo')}</h1>
        <LugarDaAcao className={css.acao ?? ''} />
      </div>

      <div className={css.abas}>
        {abas.map((aba) => {
          const Icone = aba.icone;
          return (
            <button
              key={aba.sub}
              type="button"
              className={css.aba}
              aria-pressed={aba.sub === ativa}
              onClick={() => irPara(aba.sub)}
            >
              {Icone && <Icone size={16} />}
              <span>{aba.rotulo}</span>
              {aba.contagem !== undefined && <span className={css.contagem}>{aba.contagem}</span>}
            </button>
          );
        })}
      </div>

      <ConteudoDaAba />
    </div>
  );
}
