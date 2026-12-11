// O painel do catálogo do PDV (F5-T03.a; antes o painel esquerdo de `PDVView.jsx` 1150-1673): a busca e os chips de
// categoria em cima (escondidos junto com a barra do app no celular deitado, ao rolar), a lista de produtos e a foto
// ampliada. A busca, a escolha de categorias e a grade aberta são estado do painel; o carrinho é de quem o usa.
import { useMemo, useState } from 'react';

import type { RegraDePreco } from '@modulos/precificacao/publico/dominio';
import { t } from '@plataforma/i18n/t';
import { classes } from '@plataforma/ui/componentes/classes';
import { Lightbox, type FotoAmpliada } from '@plataforma/ui/componentes/Lightbox';
import { SearchInput } from '@plataforma/ui/componentes/SearchInput';
import type { ListaDeTelaV1, ObjetoDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import { categoriasDoPdv, gruposDoPdv, produtosDoPdvV1 } from './catalogoDoPdv';
import { FiltroDeCategorias } from './FiltroDeCategorias';
import { GradeDoCatalogo } from './GradeDoCatalogo';
import { useAutoOcultarCabecalho } from './useAutoOcultarCabecalho';
import css from './PainelDoCatalogo.module.css';

export interface PropsDoPainelDoCatalogo {
  readonly produtos: ListaDeTelaV1;
  readonly categorias: ListaDeTelaV1;
  readonly vendas: ListaDeTelaV1;
  readonly regra: RegraDePreco | null;
  /** Quantas unidades de cada produto estão no carrinho. */
  readonly quantidades: ReadonlyMap<string, number>;
  readonly aoAdicionar: (produto: ObjetoDeTelaV1) => void;
  readonly aoRemoverUm: (produtoId: string) => void;
  readonly cabecalhoOculto: boolean;
  readonly definirCabecalhoOculto: (oculto: boolean) => void;
  readonly aoIrParaProdutos: () => void;
  /** O "agora" das vendas dos últimos 6 meses (padrão: o relógio do aparelho, lido quando as listas mudam). */
  readonly agora?: () => Date;
}

const RELOGIO = () => new Date();

export function PainelDoCatalogo({
  produtos,
  categorias,
  vendas,
  regra,
  quantidades,
  aoAdicionar,
  aoRemoverUm,
  cabecalhoOculto,
  definirCabecalhoOculto,
  aoIrParaProdutos,
  agora = RELOGIO,
}: PropsDoPainelDoCatalogo) {
  const [busca, setBusca] = useState('');
  const [escolhidas, setEscolhidas] = useState<readonly string[]>([]);
  const [expandido, setExpandido] = useState(false);
  const [foto, setFoto] = useState<FotoAmpliada | null>(null);
  const eventos = useAutoOcultarCabecalho(cabecalhoOculto, definirCabecalhoOculto);

  const doPdv = useMemo(() => produtosDoPdvV1(produtos), [produtos]);
  const catalogo = useMemo(
    () => categoriasDoPdv(doPdv, categorias, vendas, agora()),
    [doPdv, categorias, vendas, agora],
  );
  const grupos = useMemo(() => gruposDoPdv(catalogo, busca, escolhidas), [catalogo, busca, escolhidas]);

  const alternar = (id: string) =>
    setEscolhidas((atuais) => (atuais.includes(id) ? atuais.filter((x) => x !== id) : [...atuais, id]));

  return (
    <div className={css.painel}>
      <div className={classes(css.barra, expandido && css.expandida, cabecalhoOculto && css.oculta)}>
        <SearchInput
          className={css.busca}
          valor={busca}
          aoMudar={setBusca}
          placeholder={t('pdv.catalogo.buscar')}
          pilula
        />
        <FiltroDeCategorias
          categorias={catalogo.categorias}
          totalDeProdutos={catalogo.ativos.length}
          escolhidas={escolhidas}
          aoAlternar={alternar}
          aoLimpar={() => setEscolhidas([])}
          expandido={expandido}
          aoExpandir={setExpandido}
        />
      </div>

      <GradeDoCatalogo
        semProdutos={produtos.length === 0}
        grupos={grupos}
        regra={regra}
        quantidades={quantidades}
        eventos={eventos}
        aoAdicionar={(produto) => aoAdicionar(produto.documento)}
        aoRemoverUm={aoRemoverUm}
        aoVerFoto={setFoto}
        aoIrParaProdutos={aoIrParaProdutos}
      />

      <Lightbox foto={foto} aoFechar={() => setFoto(null)} />
    </div>
  );
}
