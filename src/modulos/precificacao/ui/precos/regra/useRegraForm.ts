// O estado do formulário da regra (F5-T06.b, F13-T04; M12): nasce da regra (ou da 1ª origem livre) uma vez só, ao
// montar. O modal é montado com `key` por regra, então um snapshot novo das listas não apaga o que está sendo digitado.
import { useState } from 'react';

import type { RegraCadastrada } from '../../../dominio/regra';
import type { ItemComNome } from '../regrasDaTela';
import {
  formularioInicial,
  type AjusteDigitado,
  type FormularioDaRegra,
  type GrupoDePreco,
  type TipoDeAjuste,
} from './formularioDaRegra';

export type QualAjuste = 'comissao' | 'desconto';

export function useRegraForm(
  regra: RegraCadastrada | null,
  origens: readonly ItemComNome[],
  regras: readonly RegraCadastrada[],
) {
  const [formulario, setFormulario] = useState<FormularioDaRegra>(() => formularioInicial(regra, origens, regras));

  const mudarAjuste = (qual: QualAjuste, mudanca: Partial<AjusteDigitado>) =>
    setFormulario((f) => ({ ...f, [qual]: { ...f[qual], ...mudanca } }));

  const mudarPreco = (grupo: GrupoDePreco, id: string, texto: string | null) =>
    setFormulario((f) => {
      const precos = { ...f.precos[grupo] };
      if (texto === null) delete precos[id];
      else precos[id] = texto;
      return { ...f, precos: { ...f.precos, [grupo]: precos } };
    });

  return {
    formulario,
    escolherOrigem: (origemId: string) => setFormulario((f) => ({ ...f, origemId })),
    ligarAjuste: (qual: QualAjuste, ligado: boolean) => mudarAjuste(qual, { ligado }),
    /** Trocar o tipo limpa o valor, como hoje. */
    trocarTipo: (qual: QualAjuste, tipo: TipoDeAjuste) => mudarAjuste(qual, { tipo, texto: '' }),
    digitarAjuste: (qual: QualAjuste, texto: string) => mudarAjuste(qual, { texto }),
    /** `null` remove o preço do item. */
    mudarPreco,
  };
}

export type RegraForm = ReturnType<typeof useRegraForm>;
