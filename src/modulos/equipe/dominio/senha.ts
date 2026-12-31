// Validação de credenciais para convites e cadastro (F8-T07, F8-T11).
export const TAMANHO_MINIMO_SENHA = 8;

export interface ValidacaoDeSenha {
  readonly valida: boolean;
  readonly motivo?: 'curta' | 'semLetra' | 'semNumero';
}

export function normalizarEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function emailValido(email: string): boolean {
  const limpo = normalizarEmail(email);
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(limpo) && limpo.length <= 320;
}

/**
 * Valida força mínima no cliente (8+ caracteres, pelo menos 1 letra e 1 número). Hoje só os testes a usam: fica, com o
 * `criarConta` da porta `Autenticacao`, para quando o cadastro pelo convite for religado (D-90, opção b; F12-T05).
 */
export function validarSenha(senha: string): ValidacaoDeSenha {
  if (senha.length < TAMANHO_MINIMO_SENHA) return { valida: false, motivo: 'curta' };
  if (!/[a-zA-Z]/.test(senha)) return { valida: false, motivo: 'semLetra' };
  if (!/\d/.test(senha)) return { valida: false, motivo: 'semNumero' };
  return { valida: true };
}
