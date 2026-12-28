// Editar venda (F5-T04.b; antes `components/Vendas/EditSaleModal.jsx`; VENEDI-01 a VENEDI-14; A8, M12, M19, A9): a
// origem, a forma e as observações; os itens; o desconto e os totais; a prévia do estoque. Sobre o `Modal`, sem fechar
// no ESC nem no fundo (VENEDI-14: perderia a edição). Só "Salvar Alterações" salva: Enter num campo não envia (A8).
// Quem abre monta o modal com a chave da venda (`key`), e o formulário nasce dela uma vez só (M12). Desde a F13-T06
// (AF-25), recebe a `VendaListada` e os produtos da sessão.
import { Edit2, Save, X } from 'lucide-react';
import { useId } from 'react';

import type { ProdutoDaTela } from '@modulos/catalogo/publico/ui/produtosDaTela';
import { t } from '@plataforma/i18n/t';
import { Modal } from '@plataforma/ui/componentes/Modal';
import type { VendaListada } from '../../../dominio/historicoV2';
import type { FonteDeEdicaoV2 } from '../dependencias';
import { DadosDaEdicao } from './DadosDaEdicao';
import { ItensDaEdicao } from './ItensDaEdicao';
import { PreviaDoEstoque } from './PreviaDoEstoque';
import { TotaisDaEdicao } from './TotaisDaEdicao';
import { useEditarVenda, type EditarVenda, type NomesDoCatalogo, type OrigemDaEdicao } from './useEditarVenda';
import type { RegistrosDoHistorico } from '../dependencias';
import css from './EditarVendaModal.module.css';

export interface PropsDoEditarVendaModal {
  readonly venda: VendaListada;
  readonly registros: RegistrosDoHistorico;
  /** As origens ativas, em A-Z (VENEDI-02): quem abre o modal as ordena. */
  readonly origens: readonly OrigemDaEdicao[];
  readonly produtos: readonly ProdutoDaTela[];
  readonly editar: EditarVenda;
  readonly aoFechar: () => void;
  readonly edicaoV2?: FonteDeEdicaoV2;
  readonly veCusto?: boolean;
  /** Os nomes de categoria e coleção, para o produto adicionado (F11-T04). */
  readonly nomes?: NomesDoCatalogo;
}

export function EditarVendaModal({
  venda,
  registros,
  origens,
  produtos,
  editar,
  aoFechar,
  edicaoV2,
  veCusto = true,
  nomes,
}: PropsDoEditarVendaModal) {
  const titulo = useId();
  const edicao = useEditarVenda(venda, origens, editar, aoFechar, registros, edicaoV2, veCusto, nomes);
  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      rotuloPor={titulo}
      fecharNoFundo={false}
      fecharNoEsc={false}
      classeDoFundo={css.fundo}
      classeDoPainel={css.painel}
    >
      <div className={css.topo}>
        <div className={css.tituloComIcone}>
          <div className={css.icone}>
            <Edit2 size={20} aria-hidden="true" />
          </div>
          <h2 id={titulo} className={css.titulo}>
            {t('vendas.editar.titulo')}
          </h2>
        </div>
        <button type="button" className={css.fechar} aria-label={t('comum.fechar')} onClick={aoFechar}>
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      {/* A8: o formulário só impede o envio; quem salva é o botão. */}
      <form className={css.formulario} onSubmit={(e) => e.preventDefault()}>
        <DadosDaEdicao edicao={edicao} origens={origens} />
        <ItensDaEdicao edicao={edicao} produtos={produtos} />
        <TotaisDaEdicao edicao={edicao} />
        <PreviaDoEstoque previa={edicao.previa} />

        {edicao.erro && (
          <div role="alert" className={css.erro}>
            {edicao.erro}
          </div>
        )}

        <div className={css.acoes}>
          <button type="button" className={css.cancelar} onClick={aoFechar} disabled={edicao.salvando}>
            {t('vendas.editar.cancelar')}
          </button>
          <button
            type="button"
            className={css.salvar}
            onClick={edicao.salvar}
            disabled={edicao.salvando || edicao.bloqueado || edicao.itens.length === 0}
          >
            <Save size={16} aria-hidden="true" />
            {t(edicao.salvando ? 'vendas.editar.salvando' : 'vendas.editar.salvar')}
          </button>
        </div>
      </form>
    </Modal>
  );
}
