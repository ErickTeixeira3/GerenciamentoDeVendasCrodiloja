// Depósitos (F5-T05.e; antes `components/Produtos/DepositosModal.jsx`; TAXDEP-07 a TAXDEP-12): criar, ligar as
// origens aos depósitos e a lista dos depósitos, com o resumo do estoque de cada um. Sobre a `Janela`, fechando pelo
// X e por "Fechar", como hoje.
import { Boxes, Plus, Warehouse } from 'lucide-react';
import { useMemo } from 'react';

import { t } from '@plataforma/i18n/t';
import { Janela } from '@plataforma/ui/componentes/Janela';
import type { ProdutoDaTela } from '@modulos/catalogo/publico/ui/telas';
import type { Deposito } from '../../dominio/deposito';
import type { AcoesDoEstoque, OrigemDoEstoque } from '../dependencias';
import { CartaoDoDeposito } from './CartaoDoDeposito';
import { ExcluirDepositoModal } from './ExcluirDepositoModal';
import { NovoDeposito } from './NovoDeposito';
import { origensEmOrdem, useDepositos } from './useDepositos';
import { VinculoDasOrigens } from './VinculoDasOrigens';
import css from './DepositosModal.module.css';

export interface PropsDosDepositos {
  /** Os depósitos ativos, em ordem (`depositosEmOrdem`). */
  readonly depositos: readonly Deposito[];
  /** As origens da loja, excluídas inclusive. */
  readonly origens: readonly OrigemDoEstoque[];
  readonly produtos: readonly ProdutoDaTela[];
  readonly acoes: AcoesDoEstoque;
  readonly aoFechar: () => void;
}

export function DepositosModal({ depositos, origens: lista, produtos, acoes, aoFechar }: PropsDosDepositos) {
  const origens = useMemo(() => origensEmOrdem(lista), [lista]);
  const saldos = useMemo(() => produtos.map((p) => p.estoquePorDeposito), [produtos]);
  const g = useDepositos(depositos, origens, saldos, acoes);
  return (
    <Janela
      aoFechar={aoFechar}
      icone={<Warehouse size={22} />}
      titulo={t('estoque.depositos.titulo')}
      subtitulo={t('estoque.depositos.subtitulo')}
      fecharNoFundo={false}
      fecharNoEsc={false}
      classes={{
        fundo: css.fundo,
        painel: `${css.painel} animate-fade-in`,
        topo: css.topo,
        icone: css.icone,
        subtitulo: css.subtitulo,
        fechar: css.fechar,
      }}
    >
      <div className={css.conteudo}>
        <NovoDeposito gestao={g} primeiro={depositos.length === 0} />
        <VinculoDasOrigens gestao={g} origens={origens} depositos={depositos} />

        <div>
          <div className={css.tituloDaLista}>
            <Boxes size={16} className={css.corPrimaria} aria-hidden="true" />
            <h3 className={css.subtituloDaSecao}>{t('estoque.depositos.cadastrados', { n: depositos.length })}</h3>
          </div>
          {depositos.length === 0 ? (
            <div className={css.vazio}>
              <Warehouse size={36} className={css.iconeVazio} aria-hidden="true" />
              <div className={css.tituloVazio}>{t('estoque.depositos.vazio')}</div>
              <p className={css.dicaVazia}>{t('estoque.depositos.vazioDica')}</p>
              <button
                type="button"
                onClick={() => void g.criarPrincipal()}
                disabled={g.enviando}
                className={css.criarPrincipal}
              >
                <Plus size={14} aria-hidden="true" /> {t('estoque.depositos.criarPrincipal')}
              </button>
            </div>
          ) : (
            <div className={css.lista}>
              {depositos.map((d) => (
                <CartaoDoDeposito
                  key={d.id}
                  deposito={d}
                  gestao={g}
                  origens={origens.filter((o) => o.depositoId === d.id)}
                  saldos={saldos}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <div className={css.rodape}>
        <button type="button" onClick={aoFechar} className={css.fecharRodape}>
          {t('comum.fechar')}
        </button>
      </div>
      {g.exclusaoPendente && (
        <ExcluirDepositoModal
          deposito={g.exclusaoPendente.deposito}
          unidades={g.exclusaoPendente.unidades}
          outros={depositos.filter((x) => x.id !== g.exclusaoPendente?.deposito.id)}
          ligadas={g.exclusaoPendente.ligadas}
          enviando={g.enviando}
          aoZerar={() => void g.confirmarExclusao()}
          aoTransferir={(destinoId) => void g.confirmarExclusao(destinoId)}
          aoCancelar={g.cancelarExclusao}
        />
      )}
    </Janela>
  );
}
