// A aba "Preços por Origem" (F5-T06.a; antes `RegrasPrecoView.jsx` 72-167 e 369-804; REGRA-03 a REGRA-08): o botão
// "Nova Regra por Origem" no topo da seção, os indicadores, a lista de regras (ou o aviso de lista vazia) e o modal da
// regra, montado por regra (M12: o formulário nasce dela uma vez só). Desde a F13-T04, as listas são as entidades: as
// regras, as origens, os produtos, as categorias e as coleções não excluídos.
import { Calendar, Plus, Sliders, Sparkles, Tag } from 'lucide-react';
import { useMemo, useState } from 'react';

import { naoExcluidosPorNome } from '@plataforma/dominio/ordenacao';
import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import { KpiCard } from '@plataforma/ui/componentes/KpiCard';
import { confirmDialog } from '@plataforma/ui/confirmacao/confirmar';
import { useValores } from '@plataforma/ui/dados/useValores';
import { useLayoutDoApp } from '@plataforma/ui/layout/layout';
import { usePodeOpcional } from '@plataforma/ui/sessao/useSessao';
import { AcaoDaAba } from '@plataforma/ui/layout/ProvedorDasAbas';
import { CartaoDaRegra } from './CartaoDaRegra';
import { useDependenciasDaPrecificacao } from './dependencias';
import { RegraFormModal } from './regra/RegraFormModal';
import { nomesPorId, regrasDaTela, regrasEmOrdem, resumoDasRegras, type RegraDaTela } from './regrasDaTela';
import css from './AbaDeOrigens.module.css';

const SEM_DADOS = Object.freeze({
  regras: [],
  origens: [],
  produtos: [],
  categorias: [],
  colecoes: [],
  origemAtual: '',
});

/** O modal aberto: a regra editada, ou `null` para uma nova. */
type Edicao = { readonly regra: RegraDaTela | null } | null;

export function AbaDeOrigens() {
  const { listas, origemAtual, acoes, abrirOrigens } = useDependenciasDaPrecificacao();
  const stores = useMemo(() => ({ ...listas, origemAtual }), [listas, origemAtual]);
  const dados = useValores(stores, SEM_DADOS);
  const regras = useMemo(() => regrasDaTela(dados.regras, dados.origens), [dados.regras, dados.origens]);
  const origens = useMemo(() => naoExcluidosPorNome(dados.origens), [dados.origens]);
  const produtos = useMemo(() => naoExcluidosPorNome(dados.produtos), [dados.produtos]);
  const categorias = useMemo(() => naoExcluidosPorNome(dados.categorias), [dados.categorias]);
  const colecoes = useMemo(() => naoExcluidosPorNome(dados.colecoes), [dados.colecoes]);
  const { irParaSecao } = useLayoutDoApp();
  const [edicao, setEdicao] = useState<Edicao>(null);
  // Só leitura (F12-T04, AF-17; D-47): sem a ação ou com a empresa suspensa ou a loja encerrada, sem os botões de escrita.
  const podeEditar = usePodeOpcional('regraPreco.editar', true);

  const emOrdem = useMemo(() => regrasEmOrdem(regras), [regras]);
  const resumo = useMemo(() => resumoDasRegras(regras, origens), [regras, origens]);
  const nomes = useMemo(
    () => ({ categorias: nomesPorId(categorias), colecoes: nomesPorId(colecoes), produtos: nomesPorId(produtos) }),
    [categorias, colecoes, produtos],
  );
  const todasComRegra = origens.length > 0 && resumo.semRegra.length === 0;

  const novaRegra = () => {
    if (origens.length === 0) {
      toast.warning(t('precos.origens.semOrigens'));
      abrirOrigens();
      return;
    }
    if (resumo.semRegra.length === 0) {
      toast.info(t('precos.origens.todasComRegra'));
      return;
    }
    setEdicao({ regra: null });
  };

  const alternar = async (regra: RegraDaTela) => {
    const ligada = regra.ativo;
    const r = await acoes.alternarAtivo(regra.id, ligada);
    if (r.ok) {
      const nome = regra.nomeDaOrigem;
      toast.info(t(ligada ? 'precos.origens.pausada' : 'precos.origens.ativada', { nome }));
    } else toast.error(t('precos.erro.status', { mensagem: mensagemDoErro(r.erro) }));
  };

  const excluir = async (regra: RegraDaTela) => {
    const confirmado = await confirmDialog({
      title: t('precos.origens.excluir.titulo'),
      message: t('precos.origens.excluir.mensagem', { nome: regra.nomeDaOrigem }),
      confirmText: t('precos.excluir.confirmar'),
      cancelText: t('precos.excluir.cancelar'),
      danger: true,
    });
    if (!confirmado) return;
    const r = await acoes.excluir(regra.id);
    if (r.ok) toast.success(t('precos.origens.excluir.feito'));
    else toast.error(t('precos.erro.excluir', { mensagem: mensagemDoErro(r.erro) }));
  };

  const usarNoPdv = (regra: RegraDaTela) => {
    if (regra.origemId) origemAtual.escolher(regra.origemId);
    irParaSecao('pdv');
  };

  return (
    <div className={css.aba}>
      {podeEditar && (
        <AcaoDaAba>
          <button type="button" className={css.nova} onClick={novaRegra} disabled={todasComRegra}>
            <Plus size={16} /> {t('precos.origens.nova')}
          </button>
        </AcaoDaAba>
      )}

      <div className={css.indicadores}>
        <KpiCard
          tom="fucsia"
          icone={<Sliders size={20} />}
          rotulo={t('precos.origens.kpi.regras')}
          valor={regras.length}
          detalhe={<div className={css.detalhe}>{t('precos.ativas', { n: resumo.ativas })}</div>}
        />
        <KpiCard
          tom="azul"
          icone={<Calendar size={20} />}
          rotulo={t('precos.origens.kpi.origens')}
          valor={
            <>
              {resumo.configuradas.size} <span className={css.deTotal}>/ {origens.length}</span>
            </>
          }
          detalhe={
            <div className={css.detalhe}>
              {resumo.semRegra.length > 0
                ? t('precos.origens.kpi.semRegra', { n: resumo.semRegra.length })
                : t('precos.origens.kpi.todasComRegra')}
            </div>
          }
        />
        <KpiCard
          tom="roxo"
          icone={<Tag size={20} />}
          rotulo={t('precos.origens.kpi.categorias')}
          valor={resumo.categorias}
        />
        <KpiCard
          tom="verde"
          icone={<Sparkles size={20} />}
          rotulo={t('precos.origens.kpi.produtos')}
          valor={resumo.produtos}
        />
      </div>

      {emOrdem.length === 0 ? (
        <div className={css.vazio}>
          <div className={css.iconeDoVazio}>
            <Sliders size={32} />
          </div>
          <div className={css.textoDoVazio}>
            <h3 className={css.tituloDoVazio}>{t('precos.origens.vazio')}</h3>
          </div>
          {podeEditar && (
            <button type="button" className={css.criar} onClick={novaRegra}>
              <Plus size={16} /> {t('precos.origens.criar')}
            </button>
          )}
        </div>
      ) : (
        <div className={css.lista}>
          {emOrdem.map((regra) => (
            <CartaoDaRegra
              key={regra.id}
              regra={regra}
              daOrigemAtual={regra.origemId === dados.origemAtual}
              nomes={nomes}
              aoAlternar={podeEditar ? () => void alternar(regra) : undefined}
              aoEditar={podeEditar ? () => setEdicao({ regra }) : undefined}
              aoUsarNoPdv={() => usarNoPdv(regra)}
              aoExcluir={podeEditar ? () => void excluir(regra) : undefined}
            />
          ))}
        </div>
      )}

      {edicao && (
        <RegraFormModal
          key={edicao.regra?.id ?? 'nova'}
          regra={edicao.regra}
          origens={origens}
          regras={regras}
          produtos={produtos}
          categorias={categorias}
          colecoes={colecoes}
          acoes={acoes}
          aoFechar={() => setEdicao(null)}
        />
      )}
    </div>
  );
}
