// O formulário da promoção (F5-T06.c; antes `PromocaoModal.jsx`; REGRA-23 a REGRA-29): nome, alvo, quantidade e
// regra, desconto, origens e "ativa". Montado por promoção (`key`), nasce dela uma vez só (M12). Como hoje, não fecha
// no ESC nem no clique fora, e o navegador confere os campos obrigatórios antes da gravação. Desde a F13-T04, a
// promoção e as origens são as entidades.
import { Check, Sparkles, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';

import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import { Modal } from '@plataforma/ui/componentes/Modal';
import { SegmentedControl } from '@plataforma/ui/componentes/SegmentedControl';
import type { PromocaoCadastrada } from '../../../dominio/promocao';
import type { AcoesDasPromocoes } from '../dependencias';
import type { ItemComNome, ListasDosAlvos } from '../promocoesDaTela';
import { AlvosDaPromocao } from './AlvosDaPromocao';
import {
  alternarId,
  formularioInicial,
  promocaoParaGravar,
  type FormularioDaPromocao,
  type ModoDeAplicacao,
  type TipoDoDesconto,
} from './formularioDaPromocao';
import css from './PromocaoFormModal.module.css';

interface Props {
  readonly promocao: PromocaoCadastrada | null;
  /** As origens ativas, por nome. */
  readonly origens: readonly ItemComNome[];
  readonly alvos: ListasDosAlvos;
  readonly acoes: AcoesDasPromocoes;
  readonly aoFechar: () => void;
}

export function PromocaoFormModal({ promocao, origens, alvos, acoes, aoFechar }: Props) {
  const [f, setF] = useState<FormularioDaPromocao>(() => formularioInicial(promocao));
  const [gravando, setGravando] = useState(false);
  const mudar = (mudanca: Partial<FormularioDaPromocao>) => setF((atual) => ({ ...atual, ...mudanca }));

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault();
    const montada = promocaoParaGravar(f);
    if (!montada.ok) {
      toast.warning(t(montada.aviso));
      return;
    }
    setGravando(true);
    const id = promocao?.id;
    const r = id ? await acoes.atualizar(id, montada.promocao) : await acoes.criar(montada.promocao);
    setGravando(false);
    if (!r.ok) {
      toast.error(t('promocoes.form.erro', { mensagem: mensagemDoErro(r.erro) }));
      return;
    }
    toast.success(t(id ? 'promocoes.form.atualizada' : 'promocoes.form.criada'));
    aoFechar();
  };

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      rotuloPor="promocao-titulo"
      fecharNoEsc={false}
      fecharNoFundo={false}
      classeDoFundo={css.fundo}
      classeDoPainel={`${css.painel} animate-slide-up`}
    >
      <div className={css.cabecalho}>
        <div className={css.identificacao}>
          <div className={css.icone}>
            <Sparkles size={20} />
          </div>
          <h2 id="promocao-titulo" className={css.titulo}>
            {t(promocao ? 'promocoes.form.editar' : 'promocoes.form.nova')}
          </h2>
        </div>
        <button type="button" className={css.fechar} onClick={aoFechar} aria-label={t('comum.fechar')}>
          <X size={18} />
        </button>
      </div>

      <form className={css.corpo} onSubmit={(e) => void enviar(e)}>
        <div>
          <label className={css.rotulo} htmlFor="promocao-nome">
            {t('promocoes.form.nome')}
          </label>
          <input
            id="promocao-nome"
            type="text"
            className={css.largo}
            value={f.nome}
            onChange={(e) => mudar({ nome: e.target.value })}
            placeholder={t('promocoes.form.exemploNome')}
            required
          />
        </div>

        <AlvosDaPromocao
          tipoAlvo={f.tipoAlvo}
          alvoIds={f.alvoIds}
          listas={alvos}
          aoTrocarTipo={(tipoAlvo) => mudar({ tipoAlvo, alvoIds: [] })}
          aoMudarAlvos={(alvoIds) => mudar({ alvoIds })}
        />

        <div className={css.duasColunas}>
          <div>
            <label className={css.rotulo} htmlFor="promocao-quantidade">
              {t('promocoes.form.quantidade')}
            </label>
            <input
              id="promocao-quantidade"
              type="number"
              min="1"
              className={css.numero}
              value={f.quantidadeMinima}
              onChange={(e) => mudar({ quantidadeMinima: Math.max(1, Number.parseInt(e.target.value, 10) || 1) })}
              required
            />
          </div>
          <div>
            <label className={css.rotulo} htmlFor="promocao-modo">
              {t('promocoes.form.regra')}
            </label>
            <select
              id="promocao-modo"
              className={css.modo}
              value={f.modoAplicacao}
              onChange={(e) => mudar({ modoAplicacao: e.target.value as ModoDeAplicacao })}
            >
              <option value="lote">{t('promocoes.form.aCada', { n: f.quantidadeMinima })}</option>
              <option value="atingiu">{t('promocoes.form.aPartirDe', { n: f.quantidadeMinima })}</option>
            </select>
          </div>
        </div>

        <div className={css.desconto}>
          <div>
            <span className={css.rotulo}>{t('promocoes.form.tipo')}</span>
            <SegmentedControl<TipoDoDesconto>
              variante="separada"
              rotulo={t('promocoes.form.tipo')}
              opcoes={[
                { valor: 'val', rotulo: 'R$' },
                { valor: 'pct', rotulo: '%' },
              ]}
              valor={f.tipoDesconto}
              aoMudar={(tipoDesconto) => mudar({ tipoDesconto })}
              className={css.tipoDoDesconto}
            />
          </div>
          <div>
            <label className={css.rotulo} htmlFor="promocao-valor">
              {t('promocoes.form.valor')}
            </label>
            <input
              id="promocao-valor"
              type="number"
              step="any"
              min="0.01"
              className={css.numero}
              value={f.valorDesconto}
              onChange={(e) => mudar({ valorDesconto: e.target.value })}
              placeholder={f.tipoDesconto === 'val' ? '5,00' : '10'}
              required
            />
          </div>
        </div>

        <div>
          <div className={css.topoDasOrigens}>
            <span className={css.rotuloDasOrigens}>{t('promocoes.form.origens')}</span>
            <label className={css.todas}>
              <input
                type="checkbox"
                checked={f.todasOrigens}
                onChange={(e) => mudar({ todasOrigens: e.target.checked })}
              />
              {t('promocoes.todasAsOrigens')}
            </label>
          </div>
          {!f.todasOrigens && (
            <div className={css.listaDeOrigens}>
              {origens.map((o) => (
                <label key={o.id} className={css.origem}>
                  <input
                    type="checkbox"
                    checked={f.origemIds.includes(o.id)}
                    onChange={() => mudar({ origemIds: alternarId(f.origemIds, o.id) })}
                  />
                  <span>{o.nome}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        <div className={css.linhaAtiva}>
          <label className={css.ativa}>
            <input type="checkbox" checked={f.ativo} onChange={(e) => mudar({ ativo: e.target.checked })} />
            {t('promocoes.form.ativa')}
          </label>
        </div>

        <div className={css.rodape}>
          <button type="button" className={css.cancelar} onClick={aoFechar} disabled={gravando}>
            {t('precos.cancelar')}
          </button>
          <button type="submit" className={css.salvar} disabled={gravando}>
            <Check size={16} /> {t(promocao ? 'promocoes.form.salvar' : 'promocoes.form.criar')}
          </button>
        </div>
      </form>
    </Modal>
  );
}
