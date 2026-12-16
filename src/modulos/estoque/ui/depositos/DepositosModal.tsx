// Depósitos (F5-T05.e; antes `components/Produtos/DepositosModal.jsx`; TAXDEP-07 a TAXDEP-12): criar, ligar as
// origens aos depósitos e a lista dos depósitos, com o resumo do estoque de cada um. Sobre o `Modal`, fechando pelo
// X e por "Fechar", como hoje.
import { Boxes, Plus, Warehouse, X } from 'lucide-react';
import { useId, useMemo } from 'react';

import { t } from '@plataforma/i18n/t';
import { Modal } from '@plataforma/ui/componentes/Modal';
import type { ListaDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import type { ProdutoDaTela } from '@modulos/catalogo/publico/ui/telas';
import { depositoPadraoV1, estoqueDoProdutoDeLegado, ordenarDepositosV1 } from '../../dominio/estoqueV1';
import type { AcoesDoEstoque } from '../dependencias';
import type { DepositoDaTela } from '../estoque/useEstoque';
import { CartaoDoDeposito } from './CartaoDoDeposito';
import { ExcluirDepositoModal } from './ExcluirDepositoModal';
import { NovoDeposito } from './NovoDeposito';
import { useDepositos, type OrigemDoDeposito } from './useDepositos';
import { VinculoDasOrigens } from './VinculoDasOrigens';
import css from './DepositosModal.module.css';

export interface PropsDosDepositos {
  readonly depositos: readonly DepositoDaTela[];
  readonly origens: ListaDeTelaV1;
  readonly produtos: readonly ProdutoDaTela[];
  readonly acoes: AcoesDoEstoque;
  readonly aoFechar: () => void;
}

const texto = (v: unknown) => (typeof v === 'string' ? v : '');

export function DepositosModal({ depositos, origens: lista, produtos, acoes, aoFechar }: PropsDosDepositos) {
  const id = useId();
  const origens = useMemo<OrigemDoDeposito[]>(
    () => lista.map((o) => ({ id: o.id, nome: texto(o['nome']), depositoId: texto(o['depositoId']) })),
    [lista],
  );
  const ordenados = useMemo(() => ordenarDepositosV1(depositos), [depositos]);
  const padraoId = useMemo(() => depositoPadraoV1(depositos)?.id ?? null, [depositos]);
  const estoques = useMemo(() => produtos.map((p) => estoqueDoProdutoDeLegado(p.doc)), [produtos]);
  const g = useDepositos(depositos, origens, estoques, padraoId, acoes);
  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      rotuloPor={`${id}-titulo`}
      fecharNoFundo={false}
      fecharNoEsc={false}
      classeDoFundo={css.fundo}
      classeDoPainel={`${css.painel} animate-fade-in`}
    >
      <div className={css.topo}>
        <div className={css.tituloComIcone}>
          <div className={css.icone}>
            <Warehouse size={22} aria-hidden="true" />
          </div>
          <div>
            <h2 id={`${id}-titulo`} className={css.titulo}>
              {t('estoque.depositos.titulo')}
            </h2>
            <p className={css.subtitulo}>{t('estoque.depositos.subtitulo')}</p>
          </div>
        </div>
        <button type="button" onClick={aoFechar} className={css.fechar} aria-label={t('comum.fechar')}>
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <div className={css.conteudo}>
        <NovoDeposito gestao={g} primeiro={depositos.length === 0} />
        <VinculoDasOrigens gestao={g} origens={origens} depositos={depositos} ordenados={ordenados} />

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
              {ordenados.map((d) => (
                <CartaoDoDeposito
                  key={d.id}
                  deposito={d}
                  gestao={g}
                  origens={origens.filter((o) => o.depositoId === d.id)}
                  estoques={estoques}
                  padraoId={padraoId}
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
    </Modal>
  );
}
