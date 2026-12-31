// O formulário da promoção (F5-T06.c; antes `PromocaoModal.jsx`; REGRA-23 a REGRA-29): nome, alvo, quantidade e
// regra, desconto, origens e "ativa". Montado por promoção (`key`), nasce dela uma vez só (M12). Como hoje, não fecha
// no ESC nem no clique fora, e o navegador confere os campos obrigatórios antes da gravação. Desde a F13-T04, a
// promoção e as origens são as entidades.
import { Check, Sparkles } from 'lucide-react';
import { useState, type FormEvent } from 'react';

import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import { Field } from '@plataforma/ui/componentes/Field';
import { Janela } from '@plataforma/ui/componentes/Janela';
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
  MODOS_DO_FORMULARIO,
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
    <Janela
      aoFechar={aoFechar}
      icone={<Sparkles size={20} />}
      titulo={t(promocao ? 'promocoes.form.editar' : 'promocoes.form.nova')}
      cabecalho="faixa"
      fecharNoEsc={false}
      fecharNoFundo={false}
      classes={{ fundo: css.fundo, painel: `${css.painel} animate-slide-up`, icone: css.icone, fechar: css.fechar }}
    >
      <form className={css.corpo} onSubmit={(e) => void enviar(e)}>
        <Field rotulo={t('promocoes.form.nome')} classeDoRotulo={css.rotulo}>
          {(campo) => (
            <input
              {...campo}
              type="text"
              className={css.largo}
              value={f.nome}
              onChange={(e) => mudar({ nome: e.target.value })}
              placeholder={t('promocoes.form.exemploNome')}
              required
            />
          )}
        </Field>

        <AlvosDaPromocao
          tipoAlvo={f.tipoAlvo}
          alvoIds={f.alvoIds}
          listas={alvos}
          aoTrocarTipo={(tipoAlvo) => mudar({ tipoAlvo, alvoIds: [] })}
          aoMudarAlvos={(alvoIds) => mudar({ alvoIds })}
        />

        <div className={css.duasColunas}>
          <Field rotulo={t('promocoes.form.quantidade')} classeDoRotulo={css.rotulo}>
            {(campo) => (
              <input
                {...campo}
                type="number"
                min="1"
                className={css.numero}
                value={f.quantidadeMinima}
                onChange={(e) => mudar({ quantidadeMinima: Math.max(1, Number.parseInt(e.target.value, 10) || 1) })}
                required
              />
            )}
          </Field>
          <Field rotulo={t('promocoes.form.regra')} classeDoRotulo={css.rotulo}>
            {(campo) => (
              <select
                {...campo}
                className={css.modo}
                value={f.modoAplicacao}
                onChange={(e) => mudar({ modoAplicacao: e.target.value })}
              >
                <option value="lote">{t('promocoes.form.aCada', { n: f.quantidadeMinima })}</option>
                <option value="atingiu">{t('promocoes.form.aPartirDe', { n: f.quantidadeMinima })}</option>
                {!MODOS_DO_FORMULARIO.includes(f.modoAplicacao) && (
                  <option value={f.modoAplicacao}>{t('promocoes.tipoDesconhecido')}</option>
                )}
              </select>
            )}
          </Field>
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
          <Field rotulo={t('promocoes.form.valor')} classeDoRotulo={css.rotulo}>
            {(campo) => (
              <input
                {...campo}
                type="number"
                step="any"
                min="0.01"
                className={css.numero}
                value={f.valorDesconto}
                onChange={(e) => mudar({ valorDesconto: e.target.value })}
                placeholder={f.tipoDesconto === 'val' ? '5,00' : '10'}
                required
              />
            )}
          </Field>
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
    </Janela>
  );
}
