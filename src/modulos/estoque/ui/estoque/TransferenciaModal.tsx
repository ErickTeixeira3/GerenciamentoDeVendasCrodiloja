// Transferência entre depósitos (F7-T07; A3): origem, destino diferente, busca, motivo e quantidades inteiras.
import { ArrowLeftRight, X } from 'lucide-react';
import { useId, useMemo, useState } from 'react';

import { CampoDeBusca, type ProdutoDaTela } from '@modulos/catalogo/publico/ui/telas';
import type { Result } from '@plataforma/dominio/erros';
import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import { Modal } from '@plataforma/ui/componentes/Modal';
import type { TransferenciaDeEstoque } from '../../aplicacao/transferenciaV2';
import { consultarEstoqueV1, estoqueDoProdutoDeLegado } from '../../dominio/estoqueV1';
import type { DepositoDaTela } from './useEstoque';
import css from './TransferenciaModal.module.css';

interface Props {
  readonly depositos: readonly DepositoDaTela[];
  readonly produtos: readonly ProdutoDaTela[];
  readonly depositoInicial: string;
  readonly transferir: (transferencia: TransferenciaDeEstoque) => Promise<Result<unknown>>;
  readonly aoFechar: () => void;
}

export function TransferenciaModal({ depositos, produtos, depositoInicial, transferir, aoFechar }: Props) {
  const id = useId();
  const inicial = depositos.some((d) => d.id === depositoInicial) ? depositoInicial : (depositos[0]?.id ?? '');
  const [origemId, setOrigemId] = useState(inicial);
  const [destinoId, setDestinoId] = useState(() => depositos.find((d) => d.id !== inicial)?.id ?? '');
  const [motivo, setMotivo] = useState('');
  const [busca, setBusca] = useState('');
  const [quantidades, setQuantidades] = useState<Readonly<Record<string, number>>>({});
  const [enviando, setEnviando] = useState(false);

  const padraoId = useMemo(() => depositos.find((d) => d.padrao)?.id ?? null, [depositos]);
  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return q ? produtos.filter((p) => p.nome.toLowerCase().includes(q)) : produtos;
  }, [produtos, busca]);

  const totalUnidades = useMemo(
    () => Object.values(quantidades).reduce((s, n) => s + (n > 0 ? n : 0), 0),
    [quantidades],
  );

  const enviar = async () => {
    if (!origemId || !destinoId || origemId === destinoId) {
      toast.warning(t('estoque.transferencia.mesmoDeposito'));
      return;
    }
    const itens = Object.entries(quantidades)
      .filter(([, q]) => Number.isInteger(q) && q > 0)
      .map(([produtoId, quantidade]) => ({ produtoId, quantidade }));
    if (itens.length === 0) {
      toast.warning(t('estoque.transferencia.vazio'));
      return;
    }
    setEnviando(true);
    try {
      const r = await transferir({ origemId, destinoId, itens, motivo });
      if (r.ok) {
        toast.success(t('estoque.transferencia.feita', { unidades: totalUnidades }));
        aoFechar();
      } else toast.error(t('estoque.transferencia.erro', { mensagem: mensagemDoErro(r.erro) }));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Modal aberto aoFechar={aoFechar} rotuloPor={`${id}-titulo`} classeDoFundo={css.fundo} classeDoPainel={css.painel}>
      <div className={css.topo}>
        <div className={css.tituloComIcone}>
          <ArrowLeftRight size={20} className={css.icone} aria-hidden="true" />
          <h2 id={`${id}-titulo`} className={css.titulo}>
            {t('estoque.transferencia.titulo')}
          </h2>
        </div>
        <button type="button" onClick={aoFechar} className={css.fechar} aria-label={t('comum.fechar')}>
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <div className={css.depositos}>
        <div className={css.campoGrupo}>
          <label htmlFor={`${id}-origem`} className={css.rotulo}>
            {t('estoque.transferencia.origem')}
          </label>
          <select
            id={`${id}-origem`}
            value={origemId}
            onChange={(e) => setOrigemId(e.target.value)}
            className={css.seletor}
          >
            {depositos.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nome}
              </option>
            ))}
          </select>
        </div>
        <div className={css.campoGrupo}>
          <label htmlFor={`${id}-destino`} className={css.rotulo}>
            {t('estoque.transferencia.destino')}
          </label>
          <select
            id={`${id}-destino`}
            value={destinoId}
            onChange={(e) => setDestinoId(e.target.value)}
            className={css.seletor}
          >
            {depositos.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nome}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className={css.campoGrupo}>
        <label htmlFor={`${id}-motivo`} className={css.rotulo}>
          {t('estoque.transferencia.motivo')}
        </label>
        <input
          id={`${id}-motivo`}
          type="text"
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          placeholder={t('estoque.transferencia.motivoPlaceholder')}
          className={css.input}
        />
      </div>

      <CampoDeBusca
        valor={busca}
        aoMudar={setBusca}
        placeholder={t('estoque.transferencia.busca')}
        variante="reposicao"
      />

      <div className={css.lista}>
        {filtrados.map((p) => {
          const saldoOrigem = consultarEstoqueV1(estoqueDoProdutoDeLegado(p.doc), origemId, padraoId);
          return (
            <div key={p.id} className={css.linha}>
              <div>
                <div className={css.nome}>{p.nome}</div>
                <div className={css.saldo}>
                  {saldoOrigem} {t('catalogo.form.un')}
                </div>
              </div>
              <input
                type="number"
                min={0}
                step={1}
                aria-label={`${p.nome}`}
                value={quantidades[p.id] ?? ''}
                onChange={(e) => {
                  const n = Math.max(0, Math.floor(Number(e.target.value) || 0));
                  setQuantidades((prev) => ({ ...prev, [p.id]: n }));
                }}
                className={css.qtd}
              />
            </div>
          );
        })}
      </div>

      <div className={css.rodape}>
        <button type="button" onClick={aoFechar} disabled={enviando} className={css.cancelar}>
          {t('catalogo.excluir.cancelar')}
        </button>
        <button
          type="button"
          onClick={() => void enviar()}
          disabled={enviando || totalUnidades === 0 || origemId === destinoId}
          className={css.confirmar}
        >
          {t('estoque.transferencia.confirmar', { unidades: totalUnidades })}
        </button>
      </div>
    </Modal>
  );
}
