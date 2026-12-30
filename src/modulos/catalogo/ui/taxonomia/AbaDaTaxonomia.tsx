// Categorias e coleções (F5-T05.d; antes `ProdutosManager.jsx` 488-584 e 2251-2698, duas cópias; TAXDEP-01 a 06):
// um componente para os dois tipos — criar, pesquisar, renomear e excluir (com o aviso dos produtos vinculados).
// Os nomes repetidos são aceitos, como hoje (TAXDEP-01). Desde a F15-T05.d (AF-66), sem a permissão ou em só leitura, a
// aba só lista.
import { Layers, Plus, Tag } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';

import { existeNomeDuplicado } from '@plataforma/dominio/texto';
import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import { confirmDialog } from '@plataforma/ui/confirmacao/confirmar';
import { useValores } from '@plataforma/ui/dados/useValores';
import { useEstadoDaAba } from '@plataforma/ui/layout/abas';
import { usePodeOpcional } from '@plataforma/ui/sessao/useSessao';
import { useDependenciasDoCatalogo } from '../dependencias';
import { CampoDeBusca } from '../filtros/CampoDeBusca';
import type { ClassificacaoDoCatalogo } from '../../dominio/entidades';
import { classificacoesEmOrdem } from '../produtos/produtoDaTela';
import { LinhaDaTaxonomia } from './LinhaDaTaxonomia';
import css from './AbaDaTaxonomia.module.css';

import type { TipoDeTaxonomia } from './tipo';

const SEM_DADOS = Object.freeze({ produtos: [], categorias: [], colecoes: [] });

export function AbaDaTaxonomia({ tipo }: { readonly tipo: TipoDeTaxonomia }) {
  const { listas, acoes } = useDependenciasDoCatalogo();
  const podeEditar = usePodeOpcional('catalogo.editar', true);
  const fontes = useMemo(
    () => ({ produtos: listas.produtos, categorias: listas.categorias, colecoes: listas.colecoes }),
    [listas],
  );
  const dados = useValores(fontes, SEM_DADOS);
  const itens = useMemo(() => classificacoesEmOrdem(dados[tipo]), [dados, tipo]);
  const produtos = useMemo(() => dados.produtos.filter((p) => !p.excluido), [dados.produtos]);
  const acoesDoTipo = acoes[tipo];
  const colecao = tipo === 'colecoes';
  const campo = colecao ? 'colecaoId' : 'categoriaId';
  const texto = (chave: string, valores?: Readonly<Record<string, string | number>>) =>
    t(`catalogo.${tipo}.${chave}`, valores);

  const [novo, setNovo] = useEstadoDaAba('novo', '');
  const [busca, setBusca] = useEstadoDaAba('busca', '');
  const [editando, setEditando] = useState<{ id: string; nome: string } | null>(null);

  const filtrados = useMemo(() => {
    const termo = busca.toLowerCase().trim();
    return termo ? itens.filter((c) => c.nome.toLowerCase().includes(termo)) : itens;
  }, [itens, busca]);
  const contagem = (id: string) => produtos.filter((p) => p[campo] === id).length;

  const criar = async (e: FormEvent) => {
    e.preventDefault();
    const nome = novo.trim();
    if (!nome) return;
    if (existeNomeDuplicado(itens, nome)) toast.warning(texto('nomeDuplicado', { nome }));
    const r = await acoesDoTipo.criar(nome);
    if (r.ok) {
      toast.success(texto('criada', { nome }));
      setNovo('');
    } else toast.error(texto('erroCriar', { mensagem: mensagemDoErro(r.erro) }));
  };

  const renomear = async (id: string) => {
    const nome = editando?.nome.trim() ?? '';
    if (!nome) return;
    if (existeNomeDuplicado(itens, nome, id)) toast.warning(texto('nomeDuplicado', { nome }));
    const r = await acoesDoTipo.renomear(id, nome);
    if (r.ok) {
      toast.success(texto('atualizada'));
      setEditando(null);
    } else toast.error(texto('erroRenomear', { mensagem: mensagemDoErro(r.erro) }));
  };

  const excluir = async (item: ClassificacaoDoCatalogo) => {
    const vinculados = contagem(item.id);
    const confirmado = await confirmDialog({
      title: texto('excluirTitulo'),
      message:
        vinculados > 0
          ? texto('excluirVinculados', { n: vinculados, nome: item.nome })
          : texto('excluirMensagem', { nome: item.nome }),
      confirmText: t('catalogo.excluir.confirmar'),
      cancelText: t('catalogo.excluir.cancelar'),
      danger: true,
    });
    if (!confirmado) return;
    const r = await acoesDoTipo.excluir(item.id);
    if (r.ok) toast.success(texto('excluida', { nome: item.nome }));
    else toast.error(texto('erroExcluir', { mensagem: mensagemDoErro(r.erro) }));
  };

  const Icone = colecao ? Layers : Tag;
  return (
    <div className={css.aba}>
      {podeEditar && (
        <form onSubmit={(e) => void criar(e)} className={css.novo}>
          <input
            type="text"
            required
            aria-label={texto('novaPlaceholder')}
            placeholder={texto('novaPlaceholder')}
            value={novo}
            onChange={(e) => setNovo(e.target.value)}
            className={css.campoNovo}
          />
          <button type="submit" className={`${css.adicionar} ${colecao ? css.daColecao : ''}`}>
            <Plus size={16} aria-hidden="true" /> {t('catalogo.taxonomia.adicionar')}
          </button>
        </form>
      )}

      {itens.length > 0 && (
        <CampoDeBusca valor={busca} aoMudar={setBusca} placeholder={texto('busca')} variante="taxonomia" />
      )}

      <div className={css.lista}>
        {itens.length === 0 ? (
          <div className={css.vazio}>
            <Icone size={36} strokeWidth={1.2} className={css.iconeVazio} aria-hidden="true" />
            <p className={css.tituloVazio}>{texto('vazia')}</p>
            <p className={css.dicaVazia}>{texto('vaziaDica')}</p>
          </div>
        ) : filtrados.length === 0 ? (
          <div className={css.semResultado}>{texto('nenhuma', { busca })}</div>
        ) : (
          filtrados.map((item) => (
            <LinhaDaTaxonomia
              key={item.id}
              item={item}
              tipo={tipo}
              produtos={contagem(item.id)}
              podeEditar={podeEditar}
              editando={editando?.id === item.id ? editando.nome : null}
              aoEditar={(nome) => setEditando({ id: item.id, nome })}
              aoCancelar={() => setEditando(null)}
              aoSalvar={() => void renomear(item.id)}
              aoExcluir={() => void excluir(item)}
            />
          ))
        )}
      </div>
    </div>
  );
}
