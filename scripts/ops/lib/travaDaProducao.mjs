// Trava das escritas na produção (F0-T03, R-0017; extraída do `ops:restaurar` na F6-T04): antes de gravar, um backup
// completo da produção, sem falhas, feito há no máximo 60 minutos. A usam o `ops:restaurar` e o executor de migrações.
// O incremental e o de uma empresa só (F15-T02) não valem aqui: só o completo leu do servidor tudo o que pode mudar.
// O código de confirmação vem de `restauracao.mjs` (`codigoDeConfirmacao`), e a confirmação do usuário, do AGENTS.md §6.
import { abrirBackup, tipoDoBackup } from './backup-local.mjs';
import { PROJETO_PRODUCAO } from './leitura.mjs';

export const VALIDADE_DO_BACKUP_ANTES_MIN = 60;

/**
 * Confere o `--backup-antes` e devolve a descrição dele (pasta e manifesto), para o código de confirmação e o REGISTRO.
 * @param {string | undefined} pasta
 * @param {(mensagem: string) => never} recusar
 * @param {number} [agora]
 * @returns {string}
 */
export function conferirBackupAntes(pasta, recusar, agora = Date.now()) {
  if (!pasta)
    recusar('Na produção, informe --backup-antes <pasta>, com um backup completo feito agora (npm run backup:prod).');
  const antes = abrirBackup(pasta);
  if (antes.resumo.projeto !== PROJETO_PRODUCAO || antes.resumo.falhas?.length)
    recusar('O --backup-antes precisa ser um backup completo da produção, sem falhas.');
  const tipo = tipoDoBackup(antes.resumo);
  if (tipo !== 'completo')
    recusar(
      `O --backup-antes é ${tipo === 'empresa' ? 'de uma empresa só' : 'incremental'}. Antes de escrever na produção, faça um completo (npm run backup:prod).`,
    );
  const idade = (agora - Date.parse(antes.resumo.fim)) / 60000;
  if (!(idade >= 0 && idade <= VALIDADE_DO_BACKUP_ANTES_MIN)) {
    recusar(
      `O --backup-antes tem ${Math.round(idade)} minutos. Faça outro: o limite é ${VALIDADE_DO_BACKUP_ANTES_MIN}.`,
    );
  }
  return `${antes.pasta} (manifesto ${antes.sha256.slice(0, 12)})`;
}
