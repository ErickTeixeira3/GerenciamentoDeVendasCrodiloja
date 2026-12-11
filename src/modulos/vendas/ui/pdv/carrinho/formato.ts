// O dinheiro do carrinho como hoje (D-81): "R$ 1234,56".
import { reaisDeCentavos, type Centavos } from '@plataforma/dominio/dinheiro';
import { formatarReaisV1 } from '@plataforma/dominio/dinheiroLegado';

export const reaisV1 = (valor: Centavos): string => formatarReaisV1(reaisDeCentavos(valor));
