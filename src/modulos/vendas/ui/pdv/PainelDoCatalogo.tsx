// O painel do catálogo do PDV (F5-T03.a; antes o painel esquerdo de `PDVView.jsx` 1150-1673): a busca e os chips de
// categoria em cima (escondidos junto com a barra do app no celular deitado, ao rolar), a lista de produtos e a foto
// ampliada. A busca, a escolha de categorias e a grade aberta são estado do painel; o carrinho é de quem o usa.
import { useMemo, useRef, useState } from 'react';

import type { ClassificacaoDoCatalogo, Produto } from '@modulos/catalogo/publico/dominio';
import type { RegraDePreco } from '@modulos/precificacao/publico/dominio';
import { t } from '@plataforma/i18n/t';
import { classes } from '@plataforma/ui/componentes/classes';
import { Lightbox, type FotoAmpliada } from '@plataforma/ui/componentes/Lightbox';
import { SearchInput } from '@plataforma/ui/componentes/SearchInput';
import type { ListaDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import { categoriasDoPdv, gruposDoPdv, produtosDoPdv } from './catalogoDoPdv';
import { FiltroDeCategorias } from './FiltroDeCategorias';
import { GradeDoCatalogo } from './GradeDoCatalogo';
import { useAutoOcultarCabecalho } from './useAutoOcultarCabecalho';
import css from './PainelDoCatalogo.module.css';

export interface PropsDoPainelDoCatalogo {
  /** Os produtos e as categorias da sessão, excluídos inclusive (F13-T05). */
  readonly produtos: readonly Produto[];
  readonly categorias: readonly ClassificacaoDoCatalogo[];
  readonly vendas?: ListaDeTelaV1;
  readonly rankingCategorias?: Readonly<Record<string, number>>;
  readonly regra: RegraDePreco | null;
  /** Quantas unidades de cada produto estão no carrinho. */
  readonly quantidades: ReadonlyMap<string, number>;
  readonly aoAdicionar: (produto: Produto) => void;
  readonly aoRemoverUm: (produtoId: string) => void;
  readonly cabecalhoOculto: boolean;
  readonly definirCabecalhoOculto: (oculto: boolean) => void;
  readonly aoIrParaProdutos: () => void;
  /** O "agora" das vendas dos últimos 6 meses (padrão: o relógio do aparelho, lido quando as listas mudam). */
  readonly agora?: () => Date;
  readonly lerFoto?: (produtoId: string) => Promise<string | null>;
}

const RELOGIO = () => new Date();

const SEM_VENDAS: ListaDeTelaV1 = [];

export function PainelDoCatalogo({
  produtos,
  categorias,
  vendas = SEM_VENDAS,
  rankingCategorias,
  regra,
  quantidades,
  aoAdicionar,
  aoRemoverUm,
  cabecalhoOculto,
  definirCabecalhoOculto,
  aoIrParaProdutos,
  agora = RELOGIO,
  lerFoto,
}: PropsDoPainelDoCatalogo) {
  const [busca, setBusca] = useState('');
  const [escolhidas, setEscolhidas] = useState<readonly string[]>([]);
  const [expandido, setExpandido] = useState(false);
  const [foto, setFoto] = useState<FotoAmpliada | null>(null);
  const fotoAbertaId = useRef<string | null>(null);
  const eventos = useAutoOcultarCabecalho(cabecalhoOculto, definirCabecalhoOculto);

  const verFoto = (pedido: { readonly id?: string; readonly url: string; readonly nome: string }) => {
    fotoAbertaId.current = pedido.id ?? null;
    if (pedido.url) setFoto({ url: pedido.url, nome: pedido.nome });
    if (pedido.id && lerFoto) {
      const id = pedido.id;
      void lerFoto(id).then((url) => {
        if (url && fotoAbertaId.current === id) setFoto({ url, nome: pedido.nome });
      });
    }
  };

  const doPdv = useMemo(() => produtosDoPdv(produtos), [produtos]);
  const catalogo = useMemo(
    () => categoriasDoPdv(doPdv, categorias, rankingCategorias ?? vendas, agora()),
    [doPdv, categorias, rankingCategorias, vendas, agora],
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
        semProdutos={doPdv.length === 0}
        grupos={grupos}
        regra={regra}
        quantidades={quantidades}
        eventos={eventos}
        aoAdicionar={aoAdicionar}
        aoRemoverUm={aoRemoverUm}
        aoVerFoto={verFoto}
        aoIrParaProdutos={aoIrParaProdutos}
      />

      <Lightbox
        foto={foto}
        aoFechar={() => {
          fotoAbertaId.current = null;
          setFoto(null);
        }}
      />
    </div>
  );
}
