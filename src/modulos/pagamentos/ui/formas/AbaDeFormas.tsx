// A aba "Formas de Pagamento" da seção Regras de Preço (F5-T06.d; antes `FormasPagamentoConfig.jsx`; REGRA-30 a
// REGRA-33): um cartão por forma registrada (`FORMAS_V1`) e "Salvar Configurações". A edição não se perde quando
// chega um snapshot novo (M12).
import { Save } from 'lucide-react';
import { useMemo, useState } from 'react';

import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import { useValores } from '@plataforma/ui/dados/useValores';
import { FORMAS_V1 } from '../../dominio/formas';
import { CartaoDaForma } from './CartaoDaForma';
import { useDependenciasDePagamentos } from './dependencias';
import { useConfigDasFormas } from './useConfigDasFormas';
import css from './AbaDeFormas.module.css';

const SEM_DADOS = Object.freeze({ formas: {} });

export function AbaDeFormas() {
  const { formas, salvar } = useDependenciasDePagamentos();
  const stores = useMemo(() => ({ formas }), [formas]);
  const { formas: gravada } = useValores(stores, SEM_DADOS);
  const { config, mudar, voltarAoServidor } = useConfigDasFormas(gravada);
  const [salvando, setSalvando] = useState(false);

  const gravar = async () => {
    const percentualInvalido = Object.values(config).some((forma) =>
      [forma.taxa, forma.desconto].some(
        (ajuste) => ajuste.ativo && ajuste.tipo === 'pct' && Number(ajuste.valor) > 100,
      ),
    );
    if (percentualInvalido) {
      toast.warning(t('pagamentos.percentualAcimaDeCem'));
      return;
    }
    setSalvando(true);
    const r = await salvar(config);
    setSalvando(false);
    if (r.ok) {
      voltarAoServidor();
      toast.success(t('pagamentos.salvos'));
    } else toast.error(t('pagamentos.erro', { mensagem: mensagemDoErro(r.erro) }));
  };

  return (
    <div className={css.aba}>
      <div className={css.grade}>
        {FORMAS_V1.entradas().map(([id, forma]) => {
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
      <div className={css.rodape}>
        <button type="button" className={css.salvar} onClick={() => void gravar()} disabled={salvando}>
          <Save size={16} /> {t('pagamentos.salvar')}
        </button>
      </div>
    </div>
  );
}
