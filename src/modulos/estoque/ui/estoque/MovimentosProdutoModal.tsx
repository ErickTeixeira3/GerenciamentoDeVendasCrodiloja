// Histórico de movimentos por produto (F7-T07): consulta sob demanda `MovimentosEstoque` ordenada por `em desc`. Desde a
// F14-T05 (AF-51), a consulta que falha mostra o motivo; antes, a promessa não tinha tratamento, e o modal ficava vazio.
import { History } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t, temTexto } from '@plataforma/i18n/t';
import { Janela } from '@plataforma/ui/componentes/Janela';
import type { ProdutoDaTela } from '@modulos/catalogo/publico/ui/telas';
import type { MovimentoDeEstoqueDto } from '../../aplicacao/transferenciaV2';
import type { Deposito } from '../../dominio/deposito';
import css from './MovimentosProdutoModal.module.css';

interface Props {
  readonly produto: ProdutoDaTela;
  readonly depositos: readonly Deposito[];
  readonly listar: (produtoId: string, limite?: number) => Promise<MovimentoDeEstoqueDto[]>;
  readonly aoFechar: () => void;
}

const DATA = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
/** O nome do tipo pelo catálogo de textos; o tipo sem texto (de outra versão do app) aparece como está gravado. */
const nomeDoTipo = (tipo: string) => {
  const chave = `estoque.movimentos.tipo.${tipo}`;
  return temTexto(chave) ? t(chave) : tipo;
};

export function MovimentosProdutoModal({ produto, depositos, listar, aoFechar }: Props) {
  const [carregando, setCarregando] = useState(true);
  const [itens, setItens] = useState<readonly MovimentoDeEstoqueDto[]>([]);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    void listar(produto.id, 50)
      .then(
        (lista) => {
          if (ativo) setItens(lista);
        },
        (causa: unknown) => {
          if (ativo) setErro(mensagemDoErro(causa));
        },
      )
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [listar, produto.id]);

  const nomesDepositos = useMemo(() => new Map(depositos.map((d) => [d.id, d.nome])), [depositos]);

  return (
    <Janela
      aoFechar={aoFechar}
      icone={<History size={20} />}
      titulo={t('estoque.movimentos.titulo', { nome: produto.nome })}
      classes={{ painel: css.painel }}
    >
      {carregando ? (
        <div className={css.estado}>{t('estoque.movimentos.carregando')}</div>
      ) : erro !== null ? (
        <div role="alert" className={css.estado}>
          {t('estoque.movimentos.erro', { mensagem: erro })}
        </div>
      ) : itens.length === 0 ? (
        <div className={css.estado}>{t('estoque.movimentos.vazio')}</div>
      ) : (
        <div className={css.lista}>
          {itens.map((m) => (
            <div key={m.id} className={css.item}>
              <div className={css.info}>
                <span className={css.tipo}>{nomeDoTipo(m.tipo)}</span>
                <span className={css.meta}>
                  {nomesDepositos.get(m.depositoId) ?? m.depositoId}
                  {m.em ? ` • ${DATA.format(m.em)}` : ''}
                </span>
                {m.motivo && <span className={css.motivo}>{m.motivo}</span>}
              </div>
              <span className={m.delta >= 0 ? css.entrada : css.saida}>{m.delta > 0 ? `+${m.delta}` : m.delta}</span>
            </div>
          ))}
        </div>
      )}

      <div className={css.rodape}>
        <button type="button" onClick={aoFechar} className={css.fecharRodape}>
          {t('comum.fechar')}
        </button>
      </div>
    </Janela>
  );
}
