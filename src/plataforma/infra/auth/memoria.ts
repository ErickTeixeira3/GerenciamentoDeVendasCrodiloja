// Adaptador em memória da porta `Autenticacao` (F3-T05), para os testes: contas fixas, com os mesmos códigos de erro
// do adaptador do Firebase. Começa sem conta logada, ou com a conta inicial.
import type { Autenticacao, ContaLogada } from '../../aplicacao/autenticacao';
import { erroApp, falha, sucesso } from '../../dominio/erros';

export interface ContaDeTeste extends ContaLogada {
  readonly senha: string;
  readonly admin?: boolean;
}

export function criarAutenticacaoEmMemoria(
  contas: readonly ContaDeTeste[],
  inicial: (ContaLogada & { readonly admin?: boolean }) | null = null,
): Autenticacao {
  let atual: (ContaLogada & { readonly admin?: boolean }) | null = inicial;
  const ouvintes = new Set<(conta: ContaLogada | null) => void>();
  const mudar = (conta: (ContaLogada & { readonly admin?: boolean }) | null) => {
    atual = conta;
    for (const ouvinte of ouvintes) ouvinte(conta ? { uid: conta.uid, email: conta.email } : null);
  };
  return {
    contaAtual: () => (atual ? { uid: atual.uid, email: atual.email } : null),
    observarConta(aoMudar) {
      ouvintes.add(aoMudar);
      aoMudar(atual ? { uid: atual.uid, email: atual.email } : null);
      return () => ouvintes.delete(aoMudar);
    },
    entrar(email, senha) {
      const conta = contas.find((c) => c.email === email && c.senha === senha);
      if (!conta) return Promise.resolve(falha(erroApp('login.credenciaisInvalidas')));
      mudar(conta);
      return Promise.resolve(sucesso({ uid: conta.uid, email: conta.email }));
    },
    sair() {
      mudar(null);
      return Promise.resolve(sucesso(undefined));
    },
    ehAdminPlataforma() {
      return Promise.resolve(atual?.admin === true);
    },
  };
}
