// Adaptador em memória da porta `Autenticacao` (F3-T05), para os testes: contas fixas, com os mesmos códigos de erro
// do adaptador do Firebase. Começa sem conta logada, ou com a conta inicial.
import type { Autenticacao, ContaLogada } from '../../aplicacao/autenticacao';
import { erroApp, falha, sucesso } from '../../dominio/erros';

export interface ContaDeTeste extends ContaLogada {
  readonly senha: string;
}

export function criarAutenticacaoEmMemoria(
  contas: readonly ContaDeTeste[],
  inicial: ContaLogada | null = null,
): Autenticacao {
  let atual = inicial;
  const ouvintes = new Set<(conta: ContaLogada | null) => void>();
  const mudar = (conta: ContaLogada | null) => {
    atual = conta;
    for (const ouvinte of ouvintes) ouvinte(conta);
  };
  return {
    contaAtual: () => atual,
    observarConta(aoMudar) {
      ouvintes.add(aoMudar);
      aoMudar(atual);
      return () => ouvintes.delete(aoMudar);
    },
    entrar(email, senha) {
      const conta = contas.find((c) => c.email === email && c.senha === senha);
      if (!conta) return Promise.resolve(falha(erroApp('login.credenciaisInvalidas')));
      mudar({ uid: conta.uid, email: conta.email });
      return Promise.resolve(sucesso({ uid: conta.uid, email: conta.email }));
    },
    sair() {
      mudar(null);
      return Promise.resolve(sucesso(undefined));
    },
  };
}
