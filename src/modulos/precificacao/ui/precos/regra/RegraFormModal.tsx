// O formulário da regra de preço por origem (F5-T06.b; antes `RegraPrecoModal.jsx`; REGRA-09 a REGRA-17): as quatro
// abas internas, o resumo e a gravação. Montado por regra (`key`), nasce dela uma vez só (M12). Como hoje, não fecha
// no ESC nem no clique fora (perderia o que foi digitado). Desde a F13-T04, as listas são as entidades.
import { Calendar, Check, Layers, Sliders, Sparkles, Tag } from 'lucide-react';
import { useMemo, useState } from 'react';

import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import type { Produto } from '@modulos/catalogo/publico/dominio';
import { ordenarPorNome } from '@plataforma/dominio/ordenacao';
import { Janela } from '@plataforma/ui/componentes/Janela';
import { Tabs } from '@plataforma/ui/componentes/Tabs';
import type { RegraCadastrada } from '../../../dominio/regra';
import type { AcoesDasRegras } from '../dependencias';
import type { ItemComNome } from '../regrasDaTela';
import { origensDisponiveis, precosValidos, regraParaGravar, type GrupoDePreco } from './formularioDaRegra';
import { GeralDaRegra } from './GeralDaRegra';
import { PriceOverrideGrid } from './PriceOverrideGrid';
import { ProdutosDaRegra } from './ProdutosDaRegra';
import { ResumoDaRegra } from './ResumoDaRegra';
import { useRegraForm } from './useRegraForm';
import css from './RegraFormModal.module.css';

type AbaInterna = 'geral' | GrupoDePreco;

interface Props {
  readonly regra: RegraCadastrada | null;
  /** As origens ativas. */
  readonly origens: readonly ItemComNome[];
  /** As regras não excluídas. */
  readonly regras: readonly RegraCadastrada[];
  readonly produtos: readonly Produto[];
  readonly categorias: readonly ItemComNome[];
  readonly colecoes: readonly ItemComNome[];
  readonly acoes: AcoesDasRegras;
  readonly aoFechar: () => void;
}

function produtosPor(produtos: readonly Produto[], campo: 'categoriaId' | 'colecaoId'): ReadonlyMap<string, number> {
  const contagem = new Map<string, number>();
  for (const p of produtos) {
    const id = p[campo];
    if (id) contagem.set(id, (contagem.get(id) ?? 0) + 1);
  }
  return contagem;
}

export function RegraFormModal(props: Props) {
  const { regra, origens, regras, produtos, categorias, colecoes, acoes, aoFechar } = props;
  const form = useRegraForm(regra, origens, regras);
  const { formulario } = form;
  const [aba, setAba] = useState<AbaInterna>('geral');
  const [gravando, setGravando] = useState(false);

  const disponiveis = useMemo(() => origensDisponiveis(origens, regras, regra), [origens, regras, regra]);
  const categoriasEmOrdem = useMemo(() => ordenarPorNome(categorias), [categorias]);
  const colecoesEmOrdem = useMemo(() => ordenarPorNome(colecoes), [colecoes]);
  const porCategoria = useMemo(() => produtosPor(produtos, 'categoriaId'), [produtos]);
  const porColecao = useMemo(() => produtosPor(produtos, 'colecaoId'), [produtos]);
  const contagens = {
    categorias: precosValidos(formulario.precos.categorias),
    colecoes: precosValidos(formulario.precos.colecoes),
    produtos: precosValidos(formulario.precos.produtos),
  };
  const semOrigem = !regra && disponiveis.length === 0;

  const salvar = async () => {
    const montada = regraParaGravar(formulario, origens, regra);
    if (!montada.ok) {
      toast.warning(t(montada.aviso));
      if (montada.voltarAoGeral) setAba('geral');
      return;
    }
    setGravando(true);
    const r = regra ? await acoes.atualizar(regra.id, montada.regra) : await acoes.criar(montada.regra);
    setGravando(false);
    if (!r.ok) {
      toast.error(t('precos.regra.erro', { mensagem: mensagemDoErro(r.erro) }));
      return;
    }
    toast.success(t(regra ? 'precos.regra.atualizada' : 'precos.regra.criada', { nome: montada.nomeDaOrigem }));
    aoFechar();
  };

  return (
    <Janela
      aoFechar={aoFechar}
      icone={<Sliders size={20} />}
      titulo={t(regra ? 'precos.regra.editar' : 'precos.regra.nova')}
      cabecalho="faixa"
      fecharNoEsc={false}
      fecharNoFundo={false}
      classes={{ fundo: css.fundo, painel: `${css.painel} animate-fade-in`, icone: css.icone, fechar: css.fechar }}
    >
      <Tabs
        variante="sublinhado"
        rotulo={t(regra ? 'precos.regra.editar' : 'precos.regra.nova')}
        ocultarZero
        ativa={aba}
        aoMudar={setAba}
        abas={[
          { id: 'geral', rotulo: t('precos.regra.aba.geral'), icone: <Calendar size={15} /> },
          {
            id: 'categorias',
            rotulo: t('precos.regra.aba.categorias'),
            icone: <Tag size={15} />,
            contagem: contagens.categorias,
          },
          {
            id: 'colecoes',
            rotulo: t('precos.regra.aba.colecoes'),
            icone: <Layers size={15} />,
            contagem: contagens.colecoes,
          },
          {
            id: 'produtos',
            rotulo: t('precos.regra.aba.produtos'),
            icone: <Sparkles size={15} />,
            contagem: contagens.produtos,
          },
        ]}
      />

      <div className={css.conteudo}>
        {aba === 'geral' && (
          <GeralDaRegra form={form} editando={Boolean(regra)} origens={regra ? origens : disponiveis} />
        )}
        {aba === 'categorias' && (
          <PriceOverrideGrid
            itens={categoriasEmOrdem}
            precos={formulario.precos.categorias}
            produtosPorItem={porCategoria}
            vazio={t('precos.regra.semCategorias')}
            tituloDoRemover={t('precos.regra.removerCategoria')}
            aoMudar={(id, texto) => form.mudarPreco('categorias', id, texto)}
          />
        )}
        {aba === 'colecoes' && (
          <PriceOverrideGrid
            itens={colecoesEmOrdem}
            precos={formulario.precos.colecoes}
            produtosPorItem={porColecao}
            vazio={t('precos.regra.semColecoes')}
            tituloDoRemover={t('precos.regra.removerColecao')}
            aoMudar={(id, texto) => form.mudarPreco('colecoes', id, texto)}
          />
        )}
        {aba === 'produtos' && (
          <ProdutosDaRegra
            produtos={produtos}
            categorias={categoriasEmOrdem}
            colecoes={colecoesEmOrdem}
            precos={formulario.precos.produtos}
            personalizados={contagens.produtos}
            aoMudar={(id, texto) => form.mudarPreco('produtos', id, texto)}
          />
        )}
      </div>

      <div className={css.rodape}>
        <ResumoDaRegra formulario={formulario} contagens={contagens} />
        <div className={css.botoes}>
          <button type="button" className={css.cancelar} onClick={aoFechar} disabled={gravando}>
            {t('precos.cancelar')}
          </button>
          <button type="button" className={css.salvar} onClick={() => void salvar()} disabled={gravando || semOrigem}>
            <Check size={16} />
            <span>
              {gravando
                ? t('precos.regra.salvando')
                : t(regra ? 'precos.regra.salvarAlteracoes' : 'precos.regra.criar')}
            </span>
          </button>
        </div>
      </div>
    </Janela>
  );
}
