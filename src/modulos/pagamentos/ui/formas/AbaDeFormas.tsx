// A aba "Formas de Pagamento" da seção Regras de Preço (F5-T06.d; antes `FormasPagamentoConfig.jsx`; REGRA-30 a
// REGRA-33): um cartão por forma registrada (o registro montado, F14-T02.b) e "Salvar Configurações". A edição não se perde quando
// chega um snapshot novo (M12). Desde a F13-T04, a aba lê as formas gravadas e grava a configuração em centavos e bp.
import { Save } from 'lucide-react';
import { useState, useSyncExternalStore } from 'react';

import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import { usePodeOpcional } from '@plataforma/ui/sessao/useSessao';
import { CartaoDaForma } from './CartaoDaForma';
import { useDependenciasDePagamentos } from './dependencias';
import { formasParaGravar } from './formularioDasFormas';
import { useConfigDasFormas } from './useConfigDasFormas';
import css from './AbaDeFormas.module.css';

export function AbaDeFormas() {
  const { formas, formasRegistradas, salvar } = useDependenciasDePagamentos();
  const { valor: gravada, carregada } = useSyncExternalStore(formas.subscribe, formas.getState);
  const { config, mudar, voltarAoServidor } = useConfigDasFormas(gravada, formasRegistradas);
  const [salvando, setSalvando] = useState(false);
  // Só leitura (F12-T04, AF-17; D-47): sem a ação ou com a empresa suspensa ou a loja encerrada, os campos ficam
  // desligados (o `fieldset`) e "Salvar" não aparece.
  const podeConfigurar = usePodeOpcional('pagamento.configurar', true);

  const gravar = async () => {
    if (!carregada) return;
    const percentualInvalido = Object.values(config).some((forma) =>
      [forma.taxa, forma.desconto].some((ajuste) => ajuste.ativo && ajuste.tipo === 'pct' && ajuste.valor > 100),
    );
    if (percentualInvalido) {
      toast.warning(t('pagamentos.percentualAcimaDeCem'));
      return;
    }
    setSalvando(true);
    const r = await salvar(formasParaGravar(config, formasRegistradas));
    setSalvando(false);
    if (r.ok) {
      voltarAoServidor();
      toast.success(t('pagamentos.salvos'));
    } else toast.error(t('pagamentos.erro', { mensagem: mensagemDoErro(r.erro) }));
  };

  return (
    <div className={css.aba}>
      <fieldset className={css.campos} disabled={!podeConfigurar}>
        <div className={css.grade}>
          {formasRegistradas.entradas().map(([id, forma]) => {
            const atual = config[id];
            return (
              atual && (
                <CartaoDaForma
                  key={id}
                  id={id}
                  forma={forma}
                  config={atual}
                  aoMudar={(qual, mudanca) => mudar(id, qual, mudanca)}
                />
              )
            );
          })}
        </div>
      </fieldset>
      {podeConfigurar && (
        <div className={css.rodape}>
          <button type="button" className={css.salvar} onClick={() => void gravar()} disabled={salvando || !carregada}>
            <Save size={16} /> {t('pagamentos.salvar')}
          </button>
        </div>
      )}
    </div>
  );
}
