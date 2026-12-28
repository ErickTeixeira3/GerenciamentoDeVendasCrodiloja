// A lista de produtos do PDV (F5-T03.a; antes `PDVView.jsx` 1321-1673; PDVCAT-01, PDVCAT-06 a PDVCAT-09): os grupos
// por categoria, cada um com o título, a quantidade e a grade de cards. Sem produto nenhum, o convite para o cadastro;
// com produtos, mas nenhum no filtro, o aviso. A lista é quem rola, e os eventos dela escondem o cabeçalho.
import { Tag } from 'lucide-react';
import { useMemo } from 'react';

import type { ElosDePreco, RegraDePreco } from '@modulos/precificacao/publico/dominio';
import { t } from '@plataforma/i18n/t';
import { ListaVirtualizada } from '@plataforma/ui/componentes/ListaVirtualizada';
import type { GrupoDoPdv, ProdutoDoPdv } from './catalogoDoPdv';
import { produtoDoCard } from './catalogoDoPdv';
import { CardDoProduto } from './CardDoProduto';
import type { EventosDaLista } from './useAutoOcultarCabecalho';
import css from './GradeDoCatalogo.module.css';

interface Props {
  readonly semProdutos: boolean;
  readonly grupos: readonly GrupoDoPdv[];
  readonly regra: RegraDePreco | null;
  /** A cadeia de preço montada na raiz de composição (F14-T02.b). */
  readonly elos: ElosDePreco;
  readonly quantidades: ReadonlyMap<string, number>;
  readonly eventos: EventosDaLista;
  readonly aoAdicionar: (produto: ProdutoDoPdv) => void;
  readonly aoRemoverUm: (produtoId: string) => void;
  readonly aoVerFoto: (foto: { readonly id?: string; readonly url: string; readonly nome: string }) => void;
  readonly aoIrParaProdutos: () => void;
}

export function GradeDoCatalogo({
  semProdutos,
  grupos,
  regra,
  elos,
  quantidades,
  eventos,
  aoAdicionar,
  aoRemoverUm,
  aoVerFoto,
  aoIrParaProdutos,
}: Props) {
  const gruposComCards = useMemo(
    () =>
      grupos.map((grupo) => ({
        ...grupo,
        cards: grupo.produtos.map((produto) => ({ produto, card: produtoDoCard(produto, regra, elos) })),
      })),
    [grupos, regra, elos],
  );

  return (
    <div className={css.lista} {...eventos}>
      {semProdutos ? (
        <div className={css.vazio}>
          <div className={css.iconeDoVazio} aria-hidden="true">
            <Tag size={32} />
          </div>
          <div>
            <h3 className={css.tituloDoVazio}>{t('pdv.catalogo.vazio.titulo')}</h3>
            <p className={css.textoDoVazio}>{t('pdv.catalogo.vazio.texto')}</p>
          </div>
          <div className={css.acoesDoVazio}>
            <button type="button" className={css.irParaProdutos} onClick={aoIrParaProdutos}>
              {t('pdv.catalogo.vazio.acao')}
            </button>
          </div>
        </div>
      ) : gruposComCards.length === 0 ? (
        <div className={css.semResultado}>{t('pdv.catalogo.semResultado')}</div>
      ) : (
        <div>
          {gruposComCards.map((grupo) => (
            <section key={grupo.id} className={css.grupo} aria-label={grupo.nome}>
              <div className={css.cabecalhoDoGrupo}>
                <div className={css.marcaDoGrupo} />
                <h3 className={css.nomeDoGrupo}>{t('pdv.catalogo.grupo', { nome: grupo.nome })}</h3>
                <span className={css.quantidadeDoGrupo}>
                  {t(grupo.produtos.length === 1 ? 'pdv.catalogo.item' : 'pdv.catalogo.itens', {
                    n: grupo.produtos.length,
                  })}
                </span>
              </div>
              <ListaVirtualizada
                itens={grupo.cards}
                alturaEstimada={180}
                className={css.grade}
                renderizarItem={({ produto, card }) => (
                  <CardDoProduto
                    key={produto.id}
                    produto={card}
                    quantidade={quantidades.get(produto.id) ?? 0}
                    aoAdicionar={() => aoAdicionar(produto)}
                    aoRemoverUm={() => aoRemoverUm(produto.id)}
                    aoVerFoto={() =>
                      (card.foto || produto.temFoto) &&
                      aoVerFoto({ id: produto.id, url: card.foto ?? '', nome: card.nome })
                    }
                  />
                )}
              />
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
