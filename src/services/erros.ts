// Mensagem de erro para as telas antigas (F3-T01), no lugar do `err.message` cru do Firebase. Junta a tradução
// da infra (código do Firebase → código do app) e o texto do código. Sai na F5, quando cada tela mostra `t(codigo)`.
import { mensagemDoErro } from '../plataforma/i18n/erros';
import { erroDoFirebase } from '../plataforma/infra/firebase/erros';

export function mensagemParaTela(erro: unknown): string {
  return mensagemDoErro(erroDoFirebase(erro));
}
