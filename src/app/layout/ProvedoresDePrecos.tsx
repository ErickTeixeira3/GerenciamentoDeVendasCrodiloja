// Os provedores das abas da seção Regras de Preço (F5-T06): a precificação, as promoções e os pagamentos, cada um com
// as dependências que o `app/` montou (`dependenciasDePrecos.ts`).
import type { ReactNode } from 'react';

import { ProvedorDePagamentos } from '@modulos/pagamentos/publico/ui';
import { ProvedorDaPrecificacao } from '@modulos/precificacao/publico/ui';
import { ProvedorDasPromocoes } from '@modulos/promocoes/publico/ui';

import type { DependenciasDePrecos } from './dependenciasDePrecos';

export function ProvedoresDePrecos({ valor, children }: { valor: DependenciasDePrecos; children: ReactNode }) {
  return (
    <ProvedorDaPrecificacao valor={valor.precificacao}>
      <ProvedorDasPromocoes valor={valor.promocoes}>
        <ProvedorDePagamentos valor={valor.pagamentos}>{children}</ProvedorDePagamentos>
      </ProvedorDasPromocoes>
    </ProvedorDaPrecificacao>
  );
}
