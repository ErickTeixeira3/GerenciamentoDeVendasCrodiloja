// Porta do Auth (F3-T05; D-72; plano §4.2). O app só conhece a conta logada (uid e e-mail) e as três operações de
// hoje: observar a conta, entrar com e-mail e senha e sair. O adaptador do Firebase fica em `plataforma/infra/auth`.
import type { Result } from '../dominio/erros';

export interface ContaLogada {
  readonly uid: string;
  readonly email: string | null;
}

export interface Autenticacao {
  /** A conta logada agora, ou `null`. */
  contaAtual(): ContaLogada | null;
  /**
   * Avisa a conta logada a cada entrada e saída. O 1º aviso vem quando a sessão guardada no aparelho termina de
   * carregar (`null` se não houver). Devolve o cancelamento.
   */
  observarConta(aoMudar: (conta: ContaLogada | null) => void): () => void;
  /** Erros: `login.*` e `rede.indisponivel`; o resto vem como `erro.inesperado`, com a causa original. */
  entrar(email: string, senha: string): Promise<Result<ContaLogada>>;
  sair(): Promise<Result<void>>;
  /**
   * Claim `plataformaAdmin` da conta logada (D-57, D-70). Sem rede para renovar o token, devolve `false`: a claim não é
   * conferida, e a conta entra pelas participações dela, como antes. Outra falha é lançada como `ErroApp`, com o motivo
   * (F14-T05, AF-51), e as participações a devolvem como falha.
   */
  ehAdminPlataforma(): Promise<boolean>;
  /** Envia e-mail gratuito de redefinição de senha pelo Firebase Auth (F8-T11; D-48). */
  enviarRedefinicaoDeSenha?(email: string): Promise<Result<void>>;
  /**
   * Cria conta com e-mail e senha (F8-T11). Nenhuma tela a usa: o cadastro público está desligado, e ela fica para
   * quando ele for religado (D-90, opção b; F12-T05).
   */
  criarConta?(email: string, senha: string): Promise<Result<ContaLogada>>;
}
