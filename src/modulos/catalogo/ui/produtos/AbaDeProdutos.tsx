// A aba Produtos (F5-T05.b; antes `ProdutosManager.jsx` 709-728 e 753-1332; PROD-*): o botão "Novo Produto" no
// cabeçalho da seção, a busca e os filtros, os avisos de lista vazia e os produtos agrupados; o formulário, a exclusão
// com confirmação, a chave de ativar (sem confirmação, PROD-13) e a foto ampliada.
import { Package, Plus, RotateCcw, Search } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';

import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import { Lightbox } from '@plataforma/ui/componentes/Lightbox';
import { confirmDialog } from '@plataforma/ui/confirmacao/confirmar';
import { useValores } from '@plataforma/ui/dados/useValores';
import { AcaoDaAba } from '@plataforma/ui/layout/ProvedorDasAbas';
import { PermissaoGate } from '@plataforma/ui/sessao/PermissaoGate';
import { useDependenciasDoCatalogo } from '../dependencias';
import { CampoDeBusca } from '../filtros/CampoDeBusca';
import { FiltrosDeClassificacao } from '../filtros/FiltrosDeClassificacao';
import { GruposDeProdutos } from '../filtros/GruposDeProdutos';
import { SeletorDeAgrupamento } from '../filtros/SeletorDeAgrupamento';
import { useFiltrosProdutos } from '../filtros/useFiltrosProdutos';
import { CartaoDoProduto } from './CartaoDoProduto';
import { classificacoesEmOrdem, useProdutosDaTela, type ProdutoDaTela } from './produtoDaTela';
import { ProdutoFormModal } from './ProdutoFormModal';
import filtrosCss from '../filtros/FiltrosDeProdutos.module.css';
import css from './AbaDeProdutos.module.css';

const SEM_CLASSIFICACOES = Object.freeze({ categorias: [], colecoes: [] });

/** O formulário aberto: um produto, ou `null` para um novo. */
type Formulario = { readonly produto: ProdutoDaTela | null } | null;

export default function AbaDeProdutos() {
  const { listas, acoes } = useDependenciasDoCatalogo();
  const classificacoes = useMemo(() => ({ categorias: listas.categorias, colecoes: listas.colecoes }), [listas]);
  const dados = useValores(classificacoes, SEM_CLASSIFICACOES);
  const produtos = useProdutosDaTela(listas.produtos, listas.saldos);
  const categorias = useMemo(() => classificacoesEmOrdem(dados.categorias), [dados.categorias]);
  const colecoes = useMemo(() => classificacoesEmOrdem(dados.colecoes), [dados.colecoes]);
  const filtros = useFiltrosProdutos({ produtos, categorias, colecoes, chave: 'filtros' });
  const [formulario, setFormulario] = useState<Formulario>(null);
  const [foto, setFoto] = useState<{ url: string; nome: string } | null>(null);
  const fotoAbertaId = useRef<string | null>(null);

  const ampliarFoto = (pedido: { id?: string; url: string; nome: string }) => {
    fotoAbertaId.current = pedido.id ?? null;
    if (pedido.url) setFoto({ url: pedido.url, nome: pedido.nome });
    if (pedido.id && acoes.produtos.lerFoto) {
      const id = pedido.id;
      // A foto que não pôde ser lida (F14-T05): fica a miniatura, e o motivo aparece.
      void acoes.produtos.lerFoto(id).then(
        (url) => {
          if (url && fotoAbertaId.current === id) setFoto({ url, nome: pedido.nome });
        },
        (erro: unknown) => {
          if (fotoAbertaId.current === id)
            toast.error(t('catalogo.foto.erroAoCarregar', { mensagem: mensagemDoErro(erro) }));
        },
      );
    }
  };

  const nomes = useMemo(
    () => ({
      categorias: new Map(categorias.map((c) => [c.id, c.nome])),
      colecoes: new Map(colecoes.map((c) => [c.id, c.nome])),
    }),
    [categorias, colecoes],
  );

  const alternar = async (p: ProdutoDaTela) => {
    const r = await acoes.produtos.alternarAtivo(p.id, p.ativo);
    if (r.ok) toast.info(t(p.ativo ? 'catalogo.produto.inativado' : 'catalogo.produto.ativado', { nome: p.nome }));
    else toast.error(t('catalogo.produto.erroSituacao', { mensagem: mensagemDoErro(r.erro) }));
  };

  const excluir = async (p: ProdutoDaTela) => {
    const confirmado = await confirmDialog({
      title: t('catalogo.excluir.titulo'),
      message: t('catalogo.excluir.mensagem', { nome: p.nome }),
      confirmText: t('catalogo.excluir.confirmar'),
      cancelText: t('catalogo.excluir.cancelar'),
      danger: true,
    });
    if (!confirmado) return;
    const r = await acoes.produtos.excluir(p.id);
    if (r.ok) toast.success(t('catalogo.excluir.feito', { nome: p.nome }));
    else toast.error(t('catalogo.excluir.erro', { mensagem: mensagemDoErro(r.erro) }));
  };

  return (
    <div className={css.aba}>
      <PermissaoGate acao="catalogo.editar" escrita>
        <AcaoDaAba>
          <button type="button" onClick={() => setFormulario({ produto: null })} className={css.novo}>
            <Plus size={16} aria-hidden="true" /> {t('catalogo.lista.novo')}
          </button>
        </AcaoDaAba>
      </PermissaoGate>

      <div className={filtrosCss.caixa}>
        <div className={filtrosCss.linha}>
          <CampoDeBusca valor={filtros.busca} aoMudar={filtros.setBusca} placeholder={t('catalogo.lista.busca')} />
          <div className={filtrosCss.contador}>
            <span className={filtrosCss.mostrando}>
              {t('catalogo.filtros.mostrando.antes')}
              <strong>{filtros.filtrados.length}</strong>
              {t('catalogo.filtros.mostrando.depois', { total: produtos.length })}
            </span>
            {filtros.temFiltro && (
              <button type="button" onClick={filtros.limpar} className={filtrosCss.limparFiltros}>
                <RotateCcw size={13} aria-hidden="true" /> {t('catalogo.filtros.limpar')}
              </button>
            )}
          </div>
        </div>
        <div className={filtrosCss.linhaDeBaixo}>
          <div className={filtrosCss.classificacoes}>
            <FiltrosDeClassificacao filtros={filtros} />
          </div>
          <SeletorDeAgrupamento valor={filtros.agrupamento} aoMudar={filtros.setAgrupamento} />
        </div>
      </div>

      {produtos.length === 0 ? (
        <div className={css.vazio}>
          <Package size={48} strokeWidth={1.2} className={css.iconeVazio} aria-hidden="true" />
          <h3 className={css.tituloVazio}>{t('catalogo.lista.vazia')}</h3>
          <p className={css.textoVazio}>{t('catalogo.lista.vaziaDica')}</p>
        </div>
      ) : filtros.filtrados.length === 0 ? (
        <div className={css.semResultado}>
          <Search size={40} strokeWidth={1.5} className={css.iconeSemResultado} aria-hidden="true" />
          <h3 className={css.tituloSemResultado}>{t('catalogo.filtros.nenhum')}</h3>
          <p className={css.textoVazio}>{t('catalogo.filtros.nenhumDica')}</p>
          <button type="button" onClick={filtros.limpar} className={css.limparDoVazio}>
            {t('catalogo.filtros.limpar')}
          </button>
        </div>
      ) : (
        <div className={css.grupos}>
          <GruposDeProdutos
            grupos={filtros.grupos}
            agrupamento={filtros.agrupamento}
            variante="grade"
            item={(p) => (
              <CartaoDoProduto
                key={p.id}
                produto={p}
                categoria={
                  (p.categoriaId ? nomes.categorias.get(p.categoriaId) : undefined) ??
                  t('catalogo.produto.semCategoria')
                }
                colecao={p.colecaoId ? nomes.colecoes.get(p.colecaoId) : undefined}
                aoAlternar={(x) => void alternar(x)}
                aoEditar={(x) => setFormulario({ produto: x })}
                aoExcluir={(x) => void excluir(x)}
                aoAmpliarFoto={ampliarFoto}
              />
            )}
          />
        </div>
      )}

      {formulario && (
        <ProdutoFormModal
          key={formulario.produto?.id ?? 'novo'}
          produto={formulario.produto}
          categorias={categorias}
          colecoes={colecoes}
          acoes={acoes.produtos}
          produtosExistentes={produtos}
          aoFechar={() => setFormulario(null)}
          aoAmpliarFoto={(pedido) =>
            ampliarFoto(formulario.produto ? { ...pedido, id: formulario.produto.id } : pedido)
          }
        />
      )}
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
