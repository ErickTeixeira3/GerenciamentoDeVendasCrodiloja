// A aba "Promoções e Combos" da seção Regras de Preço (F5-T06.c; antes `RegrasPrecoView.jsx` 806-1125; REGRA-18 a
// REGRA-22): o botão "Nova Promoção" no topo da seção, os indicadores, a lista (ou o aviso de lista vazia) e o modal
// da promoção, montado por promoção (M12: o formulário nasce dela uma vez só). Desde a F13-T04, as listas são as
// entidades não excluídas.
import { Layers, Package, Plus, Sparkles, Tag } from 'lucide-react';
import { useMemo, useState } from 'react';

import { naoExcluidosPorNome } from '@plataforma/dominio/ordenacao';
import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import { KpiCard } from '@plataforma/ui/componentes/KpiCard';
import { confirmDialog } from '@plataforma/ui/confirmacao/confirmar';
import type { PromocaoCadastrada } from '../../dominio/promocao';
import { useValores } from '@plataforma/ui/dados/useValores';
import { AcaoDaAba } from '@plataforma/ui/layout/ProvedorDasAbas';
import { usePodeOpcional } from '@plataforma/ui/sessao/useSessao';
import { CartaoDaPromocao } from './CartaoDaPromocao';
import { useDependenciasDasPromocoes } from './dependencias';
import { PromocaoFormModal } from './formulario/PromocaoFormModal';
import { promocoesEmOrdem, resumoDasPromocoes } from './promocoesDaTela';
import css from './AbaDePromocoes.module.css';

const SEM_DADOS = Object.freeze({ promocoes: [], origens: [], produtos: [], categorias: [], colecoes: [] });

type Edicao = { readonly promocao: PromocaoCadastrada | null } | null;

export function AbaDePromocoes() {
  const { listas, acoes, estrategias } = useDependenciasDasPromocoes();
  const dados = useValores(listas, SEM_DADOS);
  const promocoes = useMemo(() => promocoesEmOrdem(dados.promocoes), [dados.promocoes]);
  const origens = useMemo(() => naoExcluidosPorNome(dados.origens), [dados.origens]);
  const produtos = useMemo(() => naoExcluidosPorNome(dados.produtos), [dados.produtos]);
  const categorias = useMemo(() => naoExcluidosPorNome(dados.categorias), [dados.categorias]);
  const colecoes = useMemo(() => naoExcluidosPorNome(dados.colecoes), [dados.colecoes]);
  const [edicao, setEdicao] = useState<Edicao>(null);
  // Só leitura (F12-T04, AF-17; D-47): sem a ação ou com a empresa suspensa ou a loja encerrada, sem os botões de escrita.
  const podeEditar = usePodeOpcional('promocao.editar', true);
  const resumo = useMemo(() => resumoDasPromocoes(promocoes), [promocoes]);
  const alvos = useMemo(() => ({ categorias, colecoes, produtos }), [categorias, colecoes, produtos]);

  const alternar = async (promocao: PromocaoCadastrada) => {
    const ligada = promocao.ativo;
    const r = await acoes.alternarAtivo(promocao.id, ligada);
    if (r.ok) {
      const { nome } = promocao;
      toast.info(t(ligada ? 'promocoes.desativada' : 'promocoes.ativada', { nome }));
    } else toast.error(t('precos.erro.status', { mensagem: mensagemDoErro(r.erro) }));
  };

  const excluir = async (promocao: PromocaoCadastrada) => {
    const confirmado = await confirmDialog({
      title: t('promocoes.excluir.titulo'),
      message: t('promocoes.excluir.mensagem', { nome: promocao.nome }),
      confirmText: t('precos.excluir.confirmar'),
      cancelText: t('precos.excluir.cancelar'),
      danger: true,
    });
    if (!confirmado) return;
    const r = await acoes.excluir(promocao.id);
    if (r.ok) toast.success(t('promocoes.excluir.feito'));
    else toast.error(t('promocoes.excluir.erro', { mensagem: mensagemDoErro(r.erro) }));
  };

  const nova = () => setEdicao({ promocao: null });

  return (
    <div className={css.aba}>
      {podeEditar && (
        <AcaoDaAba>
          <button type="button" className={css.nova} onClick={nova}>
            <Plus size={16} /> {t('promocoes.nova')}
          </button>
        </AcaoDaAba>
      )}

      <div className={css.indicadores}>
        <KpiCard
          tom="primaria"
          icone={<Sparkles size={20} />}
          rotulo={t('promocoes.kpi.cadastradas')}
          valor={promocoes.length}
          detalhe={<div className={css.detalhe}>{t('precos.ativas', { n: resumo.ativas })}</div>}
        />
        <KpiCard tom="verde" icone={<Tag size={20} />} rotulo={t('promocoes.kpi.categoria')} valor={resumo.categoria} />
        <KpiCard tom="roxo" icone={<Layers size={20} />} rotulo={t('promocoes.kpi.colecao')} valor={resumo.colecao} />
        <KpiCard
          tom="amarelo"
          icone={<Package size={20} />}
          rotulo={t('promocoes.kpi.produto')}
          valor={resumo.produto}
        />
      </div>

      {promocoes.length === 0 ? (
        <div className={css.vazio}>
          <div className={css.iconeDoVazio}>
            <Sparkles size={32} />
          </div>
          <div className={css.textoDoVazio}>
            <h3 className={css.tituloDoVazio}>{t('promocoes.vazio')}</h3>
          </div>
          <div className={css.botoesDoVazio}>
            {podeEditar && (
              <button type="button" className={css.criar} onClick={nova}>
                <Plus size={16} /> {t('promocoes.criar')}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className={css.lista}>
          {promocoes.map((promocao) => (
            <CartaoDaPromocao
              key={promocao.id}
              promocao={promocao}
              listas={alvos}
              estrategias={estrategias}
              aoAlternar={podeEditar ? () => void alternar(promocao) : undefined}
              aoEditar={podeEditar ? () => setEdicao({ promocao }) : undefined}
              aoExcluir={podeEditar ? () => void excluir(promocao) : undefined}
            />
          ))}
        </div>
      )}

      {edicao && (
        <PromocaoFormModal
          key={edicao.promocao?.id ?? 'nova'}
          promocao={edicao.promocao}
          origens={origens}
          alvos={alvos}
          acoes={acoes}
          aoFechar={() => setEdicao(null)}
        />
      )}
    </div>
  );
}
