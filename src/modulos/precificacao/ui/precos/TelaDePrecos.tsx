// A seção Regras de Preço (F5-T06.a; antes o topo e as abas de `components/RegrasPreco/RegrasPrecoView.jsx`;
// REGRA-01, REGRA-02): o título, o botão da aba ativa (que a aba põe com `AcaoDaAba`) e a barra de abas. As abas são
// de módulos diferentes (origens: precificação; promoções; formas de pagamento), declaradas por cada um (`AbaDef`) e
// dadas pelo `app/`; a contagem vem do tamanho da coleção que a aba pede.
import { t } from '@plataforma/i18n/t';
import { Tabs } from '@plataforma/ui/componentes/Tabs';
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

      <Tabs
        rotulo={t('precos.titulo')}
        tamanho="grande"
        ativa={ativa}
        aoMudar={irPara}
        className={css.abas}
        abas={abas.map(({ sub, rotulo, icone: Icone, contagem }) => ({
          id: sub,
          rotulo,
          icone: Icone && <Icone size={16} />,
          contagem,
        }))}
      />

      <ConteudoDaAba />
    </div>
  );
}
