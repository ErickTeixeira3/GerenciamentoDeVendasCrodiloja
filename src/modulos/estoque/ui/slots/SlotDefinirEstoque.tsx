// Atalho "Definir estoque" no slot `catalogo.produto.formulario` (F7-T08; A4, D-43, D-73). O slot fica dentro do
// `<form>` do produto: o Enter na quantidade aplica o estoque, e não envia o formulário (F15-T03.a, AF-54).
import { Edit3 } from 'lucide-react';
import { useContext, useId, useMemo, useState, type KeyboardEvent } from 'react';

import type { ProdutoDaTela } from '@modulos/catalogo/publico/ui/telas';
import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import { useValores } from '@plataforma/ui/dados/useValores';
import type { DadosDoSlot } from '@plataforma/ui/layout/Slots';
import { depositosEmOrdem } from '../../dominio/deposito';
import { ContextoDoEstoque, type DependenciasDoEstoque } from '../dependencias';
import { estoqueNoDeposito } from '../estoque/useEstoque';
import css from './SlotDefinirEstoque.module.css';

const VAZIO = Object.freeze({ depositos: [] });

function ControleDefinir({ produto, deps }: { readonly produto: ProdutoDaTela; readonly deps: DependenciasDoEstoque }) {
  const id = useId();
  const { depositos: depsLista } = useValores({ depositos: deps.listas.depositos }, VAZIO);
  const { selecionada } = useValores({ selecionada: deps.depositoSelecionado }, { selecionada: '' });
  const depositos = useMemo(() => depositosEmOrdem(depsLista), [depsLista]);
  const padraoId = useMemo(() => depositos.find((d) => d.padrao)?.id ?? depositos[0]?.id ?? '', [depositos]);

  const inicialDeposito = depositos.some((d) => d.id === selecionada) ? selecionada : padraoId;
  const [aberto, setAberto] = useState(false);
  const [depositoId, setDepositoId] = useState(inicialDeposito);
  const [valor, setValor] = useState('0');
  const [salvando, setSalvando] = useState(false);

  const ativoId = depositos.some((d) => d.id === depositoId) ? depositoId : padraoId;
  const saldoNoDeposito = ativoId ? estoqueNoDeposito(produto, ativoId) : produto.estoque;

  const abrir = () => {
    const dep = depositos.some((d) => d.id === selecionada) ? selecionada : padraoId;
    setDepositoId(dep);
    setValor(String(dep ? estoqueNoDeposito(produto, dep) : produto.estoque));
    setAberto(true);
  };

  const aplicar = async () => {
    // O campo vazio não é 0: sem isto, apagar o número e aplicar zerava o saldo (F15-T05.b, AF-61).
    const novo = valor.trim() === '' ? NaN : Number(valor);
    if (!Number.isInteger(novo)) {
      toast.warning(t('estoque.ajuste.invalido'));
      return;
    }
    setSalvando(true);
    try {
      const r = await deps.acoes.definir({
        produtoId: produto.id,
        novo,
        depositoId: ativoId || null,
        estoqueNaTela: saldoNoDeposito,
      });
      if (r.ok) {
        toast.success(t('estoque.definir.feito'));
        setAberto(false);
      } else toast.error(t('estoque.ajuste.erro', { mensagem: mensagemDoErro(r.erro) }));
    } finally {
      setSalvando(false);
    }
  };

  const aplicarNoEnter = (evento: KeyboardEvent<HTMLInputElement>) => {
    if (evento.key !== 'Enter') return;
    evento.preventDefault();
    if (!salvando) void aplicar();
  };

  return (
    <div className={css.bloco}>
      <span className={css.rotulo}>{t('catalogo.form.estoque')}</span>
      {!aberto ? (
        <div className={css.resumo}>
          <span className={`${css.saldo} ${produto.estoque < 0 ? css.negativo : ''}`}>
            {t('catalogo.produto.unidades', { n: produto.estoque })}
          </span>
          {depositos.length > 0 && (
            <button type="button" onClick={abrir} className={css.atalho}>
              <Edit3 size={12} aria-hidden="true" /> {t('estoque.definir.atalho')}
            </button>
          )}
        </div>
      ) : (
        <div className={css.editor}>
          <select
            aria-label={t('estoque.definir.deposito')}
            value={ativoId}
            onChange={(e) => {
              const novoDep = e.target.value;
              setDepositoId(novoDep);
              setValor(String(estoqueNoDeposito(produto, novoDep)));
            }}
            className={css.seletor}
          >
            {depositos.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nome}
              </option>
            ))}
          </select>
          <input
            id={`${id}-qtd`}
            type="number"
            step="1"
            aria-label={t('estoque.definir.quantidade')}
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            onKeyDown={aplicarNoEnter}
            className={css.quantidade}
          />
          <div className={css.botoes}>
            <button type="button" onClick={() => setAberto(false)} disabled={salvando} className={css.cancelar}>
              {t('catalogo.excluir.cancelar')}
            </button>
            <button type="button" onClick={() => void aplicar()} disabled={salvando} className={css.aplicar}>
              {t('estoque.definir.aplicar')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function SlotDefinirEstoque({ dados }: { readonly dados: DadosDoSlot }) {
  const produto = dados['produto'] as ProdutoDaTela | undefined;
  const deps = useContext(ContextoDoEstoque);
  if (!produto) return null;
  if (!deps) {
    return (
      <div className={css.bloco}>
        <span className={css.rotulo}>{t('catalogo.form.estoque')}</span>
        <div className={css.resumo}>
          <span className={css.saldo}>{t('catalogo.produto.unidades', { n: produto.estoque })}</span>
        </div>
      </div>
    );
  }
  return <ControleDefinir produto={produto} deps={deps} />;
}
