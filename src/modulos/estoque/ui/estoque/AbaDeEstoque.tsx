// A aba Estoque da seção Produtos (F5-T05.c; antes `ProdutosManager.jsx` 730-750 e 1334-2249; EST-*): o botão da
// reposição em lote no cabeçalho da seção, o depósito, os indicadores, os filtros e os produtos agrupados, com o
// ajuste rápido. Os depósitos abrem num modal. A aba é do módulo de estoque, na seção do catálogo (D-73).
import { ArrowLeftRight, Box, Search, TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';

import { t } from '@plataforma/i18n/t';
import { useValores } from '@plataforma/ui/dados/useValores';
import { useEstadoDaAba } from '@plataforma/ui/layout/abas';
import { AcaoDaAba } from '@plataforma/ui/layout/ProvedorDasAbas';
import { usePodeOpcional } from '@plataforma/ui/sessao/useSessao';
import { PermissaoGate } from '@plataforma/ui/sessao/PermissaoGate';
import { GruposDeProdutos, useProdutosDaTela, type ProdutoDaTela } from '@modulos/catalogo/publico/ui/telas';
import type { Eixo } from '@modulos/catalogo/publico/dominio';
import { DepositosModal } from '../depositos/DepositosModal';
import { useDependenciasDoEstoque } from '../dependencias';
import { ReposicaoLoteModal } from '../reposicao/ReposicaoLoteModal';
import { LinhaDoEstoque } from './LinhaDoEstoque';
import { MovimentosProdutoModal } from './MovimentosProdutoModal';
import { IndicadoresDoEstoque, SeletorDeDeposito } from './PainelDoDeposito';
import { TransferenciaModal } from './TransferenciaModal';
import { FiltrosDoEstoque } from './FiltrosDoEstoque';
import { useEstoque } from './useEstoque';
import css from './AbaDeEstoque.module.css';

const SEM_DADOS = Object.freeze({ categorias: [], colecoes: [], depositos: [], origens: [] });

export default function AbaDeEstoque() {
  const { listas, depositoSelecionado, acoes } = useDependenciasDoEstoque();
  const podeEditarDeposito = usePodeOpcional('deposito.editar', true);
  const podeConfigurarEstoque = usePodeOpcional('estoque.configurar', true);
  const podeGerirDepositos = podeEditarDeposito || podeConfigurarEstoque;
  // Sem a permissão ou em só leitura, a linha não oferece ajustar nem definir (F15-T05.d, AF-66).
  const podeAjustar = usePodeOpcional('estoque.ajustar', true);
  const podeDefinir = usePodeOpcional('estoque.definir', true);
  const fontes = useMemo(
    () => ({
      categorias: listas.categorias,
      colecoes: listas.colecoes,
      depositos: listas.depositos,
      origens: listas.origens,
    }),
    [listas],
  );
  const dados = useValores(fontes, SEM_DADOS);
  const produtos = useProdutosDaTela(listas.produtos, listas.saldos);
  const { escolhido } = useValores({ escolhido: depositoSelecionado }, { escolhido: '' });
  const depositoId = escolhido || null;
  const e = useEstoque({ ...dados, produtos, depositoId, acoes });
  const [repondo, setRepondo] = useState(false);
  const [transferindo, setTransferindo] = useState(false);
  const [gerenciando, setGerenciando] = useState(false);
  const [movimentoProduto, setMovimentoProduto] = useState<ProdutoDaTela | null>(null);
  // O agrupamento da reposição continua entre uma abertura e outra, como hoje.
  const agrupamentoDaReposicao = useEstadoDaAba<Eixo>('agrupamentoDaReposicao', 'categoria');

  const nomes = useMemo(
    () => ({
      categorias: new Map(e.categorias.map((c) => [c.id, c.nome])),
      colecoes: new Map(e.colecoes.map((c) => [c.id, c.nome])),
    }),
    [e.categorias, e.colecoes],
  );

  return (
    <div className={css.aba}>
      <PermissaoGate acao={['estoque.transferir', 'estoque.repor']} escrita>
        <AcaoDaAba>
          <div className={css.acoesDoTopo}>
            {e.depositos.length >= 2 && acoes.transferir && (
              <PermissaoGate acao="estoque.transferir" escrita>
                <button type="button" onClick={() => setTransferindo(true)} className={css.transferir}>
                  <ArrowLeftRight size={16} aria-hidden="true" /> {t('estoque.transferencia.abrir')}
                </button>
              </PermissaoGate>
            )}
            <PermissaoGate acao="estoque.repor" escrita>
              <button type="button" onClick={() => setRepondo(true)} className={css.repor}>
                <TrendingUp size={16} aria-hidden="true" /> {t('estoque.reposicao.abrir')}
              </button>
            </PermissaoGate>
          </div>
        </AcaoDaAba>
      </PermissaoGate>

      <SeletorDeDeposito
        depositos={e.depositos}
        depositoId={depositoId}
        aoEscolher={(id) => depositoSelecionado.escolher(id ?? '')}
        aoGerenciar={podeGerirDepositos ? () => setGerenciando(true) : undefined}
      />
      <IndicadoresDoEstoque indicadores={e.indicadores} />
      <FiltrosDoEstoque estoque={e} />

      {e.produtos.length === 0 ? (
        <div className={css.vazio}>
          <Box size={48} strokeWidth={1.2} className={css.iconeVazio} aria-hidden="true" />
          <h3 className={css.tituloVazio}>{t('catalogo.lista.vazia')}</h3>
          <p className={css.textoVazio}>{t('estoque.lista.vaziaDica')}</p>
        </div>
      ) : e.filtros.filtrados.length === 0 ? (
        <div className={css.semResultado}>
          <Search size={40} strokeWidth={1.5} className={css.iconeSemResultado} aria-hidden="true" />
          <h3 className={css.tituloSemResultado}>{t('catalogo.filtros.nenhum')}</h3>
          <p className={css.textoVazio}>{t('estoque.lista.nenhumDica')}</p>
          <button type="button" onClick={e.filtros.limpar} className={css.limparDoVazio}>
            {t('catalogo.filtros.limpar')}
          </button>
        </div>
      ) : (
        <div className={css.grupos}>
          <GruposDeProdutos
            grupos={e.filtros.grupos}
            agrupamento={e.filtros.agrupamento}
            variante="linhas"
            item={(p) => (
              <LinhaDoEstoque
                key={p.id}
                produto={p}
                estoque={e.estoqueDe(p)}
                categoria={
                  (p.categoriaId ? nomes.categorias.get(p.categoriaId) : undefined) ??
                  t('catalogo.produto.semCategoria')
                }
                colecao={p.colecaoId ? nomes.colecoes.get(p.colecaoId) : undefined}
                deposito={e.deposito}
                temDepositos={e.depositos.length > 0}
                edicao={podeDefinir && e.editando?.id === p.id ? e.editando.valor : null}
                aoMudarEdicao={e.mudarEdicao}
                aoEditar={podeDefinir ? () => e.editar(p) : undefined}
                aoCancelar={e.cancelarEdicao}
                aoSalvar={() => void e.salvarDireto(p, e.editando?.valor ?? '')}
                aoPasso={podeAjustar ? (delta) => void e.passo(p, delta) : undefined}
                {...(acoes.listarMovimentos ? { aoHistorico: () => setMovimentoProduto(p) } : {})}
              />
            )}
          />
        </div>
      )}

      {repondo && (
        <ReposicaoLoteModal
          estoque={e}
          depositoId={depositoId}
          agrupamento={agrupamentoDaReposicao}
          repor={acoes.repor}
          aoFechar={() => setRepondo(false)}
        />
      )}
      {gerenciando && (
        <DepositosModal
          depositos={e.depositos}
          origens={dados.origens}
          produtos={e.produtos}
          acoes={acoes}
          aoFechar={() => setGerenciando(false)}
        />
      )}
      {transferindo && acoes.transferir && (
        <TransferenciaModal
          depositos={e.depositos}
          produtos={e.produtos}
          depositoInicial={depositoId}
          transferir={acoes.transferir}
          aoFechar={() => setTransferindo(false)}
        />
      )}
      {movimentoProduto && acoes.listarMovimentos && (
        <MovimentosProdutoModal
          produto={movimentoProduto}
          depositos={e.depositos}
          listar={acoes.listarMovimentos}
          aoFechar={() => setMovimentoProduto(null)}
        />
      )}
    </div>
  );
}
