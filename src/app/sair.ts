// Sair da conta pela barra ou pelas telas do gate (F4-T06.b; plano §4.6, passo 5): com envios pendentes (sem rede), a
// conta continua aberta e o aviso diz por quê; o cache do aparelho só é apagado depois que eles sobem.
import { toast } from '../components/Common/ToastContainer';
import { sairDaConta } from './composicao.firebase';
import { mensagemDoErro } from '@plataforma/i18n/erros';

export async function sairComAviso(): Promise<void> {
  const saiu = await sairDaConta();
  if (!saiu.ok) toast.error(mensagemDoErro(saiu.erro), 8000);
}
