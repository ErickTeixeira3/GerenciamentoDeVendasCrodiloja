// Novo e editar produto (F5-T05.b; antes `ProdutosManager.jsx` 2700-3058; PROD-15 a PROD-20): foto, nome, categoria,
// coleção, preços, estoque e situação. Sobre o `Modal`, fechando só pelo X, como hoje. Quem abre monta o modal com a
// chave do produto (`key`), e o formulário nasce dele uma vez só (M12).
import { Loader2, X } from 'lucide-react';
import { useId } from 'react';

import type { NomeDoLimite } from '@plataforma/assinatura/assinatura';
import { t } from '@plataforma/i18n/t';
import { Modal } from '@plataforma/ui/componentes/Modal';
import { Slot } from '@plataforma/ui/layout/Slots';
import { UsoDoPlano } from '@plataforma/ui/sessao/UsoDoPlano';
import { useLimitesDoCadastro } from '@plataforma/ui/sessao/useLimitesDoCadastro';
import type { ClassificacaoDoCatalogo } from '../../dominio/entidades';
import type { AcoesDoCatalogo } from '../dependencias';
import { FotoDoProduto } from './FotoDoProduto';
import type { ProdutoDaTela } from './produtoDaTela';
import { useProdutoForm } from './useProdutoForm';
import css from './ProdutoFormModal.module.css';

export interface PropsDoFormulario {
  /** `null` = novo produto. */
  readonly produto: ProdutoDaTela | null;
  readonly categorias: readonly ClassificacaoDoCatalogo[];
  readonly colecoes: readonly ClassificacaoDoCatalogo[];
  readonly acoes: AcoesDoCatalogo['produtos'];
  readonly aoFechar: () => void;
  readonly aoAmpliarFoto: (foto: { url: string; nome: string }) => void;
  readonly produtosExistentes?: readonly ProdutoDaTela[];
}

export function ProdutoFormModal({
  produto,
  categorias,
  colecoes,
  acoes,
  aoFechar,
  aoAmpliarFoto,
  produtosExistentes = [],
}: PropsDoFormulario) {
  const id = useId();
  const form = useProdutoForm(produto, categorias, colecoes, acoes, aoFechar, produtosExistentes);
  const ocupado = form.salvando || form.convertendo;
  // O "N de M" do plano (F14-T03.c; plano §4.6): o produto novo conta em produtos, e a foto, só num produto sem foto
  // (também a que volta depois de removida, D-87).
  const recursos: NomeDoLimite[] = [];
  if (!form.editando) recursos.push('produtos');
  if (form.foto && !produto?.temFoto) recursos.push('fotos');
  const limites = useLimitesDoCadastro(recursos);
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
        <h2 id={`${id}-titulo`} className={css.titulo}>
          {t(form.editando ? 'catalogo.form.editar' : 'catalogo.form.novo')}
        </h2>
        <button type="button" onClick={aoFechar} className={css.fechar} aria-label={t('comum.fechar')}>
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <form
        className={css.formulario}
        onSubmit={(e) => {
          e.preventDefault();
          void form.salvar();
        }}
      >
        <FotoDoProduto form={form} aoAmpliar={aoAmpliarFoto} />

        <div>
          <label htmlFor={`${id}-nome`} className={css.rotuloDoCampo}>
            {t('catalogo.form.nome')}
          </label>
          <input
            id={`${id}-nome`}
            type="text"
            required
            placeholder={t('catalogo.form.nomeExemplo')}
            value={form.nome}
            onChange={(e) => form.setNome(e.target.value)}
            className={css.largo}
          />
        </div>

        <div>
          <label htmlFor={`${id}-categoria`} className={css.rotuloDoCampo}>
            {t('catalogo.form.categoria')}
          </label>
          <select
            id={`${id}-categoria`}
            value={form.categoriaId}
            onChange={(e) => form.setCategoriaId(e.target.value)}
            className={css.largo}
          >
            <option value="">{t('catalogo.form.selecioneCategoria')}</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id} className={css.opcao}>
                {c.nome}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor={`${id}-colecao`} className={css.rotuloDoCampo}>
            {t('catalogo.form.colecao')}
          </label>
          <select
            id={`${id}-colecao`}
            value={form.colecaoId}
            onChange={(e) => form.setColecaoId(e.target.value)}
            className={css.largo}
          >
            <option value="">{t('catalogo.form.selecioneColecao')}</option>
            {colecoes.map((c) => (
              <option key={c.id} value={c.id} className={css.opcao}>
                {c.nome}
              </option>
            ))}
          </select>
        </div>

        <div className={css.duasColunas}>
          <div>
            <label htmlFor={`${id}-preco`} className={css.rotuloDoCampo}>
              {t('catalogo.form.precoVenda')}
            </label>
            <input
              id={`${id}-preco`}
              type="text"
              inputMode="numeric"
              required
              placeholder="R$ 0,00"
              value={form.preco}
              onChange={(e) => form.setPreco(e.target.value)}
              className={`${css.largo} ${css.forte}`}
            />
          </div>
          <div>
            <label htmlFor={`${id}-custo`} className={css.rotuloDoCampo}>
              {t('catalogo.form.precoCusto')}
            </label>
            <input
              id={`${id}-custo`}
              type="text"
              inputMode="numeric"
              placeholder="R$ 0,00"
              value={form.precoCusto}
              onChange={(e) => form.setPrecoCusto(e.target.value)}
              className={css.largo}
            />
          </div>
        </div>

        <div className={css.duasColunas}>
          <div>{produto && <Slot nome="catalogo.produto.formulario" dados={{ produto }} />}</div>
          <div className={css.colunaDaSituacao}>
            <span className={css.rotuloDoCampo}>{t('catalogo.form.situacao')}</span>
            <button
              type="button"
              aria-pressed={form.ativo}
              onClick={() => form.setAtivo(!form.ativo)}
              className={css.situacao}
            >
              <span className={form.ativo ? css.ativo : css.inativo}>
                {t(form.ativo ? 'catalogo.produto.ativo' : 'catalogo.produto.inativo')}
              </span>
              <span className={`${css.trilho} ${form.ativo ? css.trilhoLigado : ''}`}>
                <span className={`${css.botaoDaChave} ${form.ativo ? css.botaoLigado : ''}`} />
              </span>
            </button>
          </div>
        </div>

        <UsoDoPlano limites={limites} />
        <button
          type="submit"
          disabled={ocupado || !limites.podeSalvar}
          className={`${css.salvar} ${form.salvando ? css.salvando : ''}`}
        >
          {form.salvando && <Loader2 size={18} className="animate-spin" aria-hidden="true" />}
          {form.salvando
            ? t('catalogo.form.salvando')
            : t(form.editando ? 'catalogo.form.atualizar' : 'catalogo.form.cadastrar')}
        </button>
      </form>
    </Modal>
  );
}
