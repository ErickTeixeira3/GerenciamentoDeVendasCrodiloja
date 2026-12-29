// Repositório de erros do app (F8-T08; D-78; plano §5.1 e §5.2): grava em `ErrosApp/{uid}-{AAAA-MM-DD}-{hash}`
// (somente criação, deduplicado no aparelho) e lista erros recentes para o diagnóstico do admin da plataforma.
import { chaveDaConta, chaveLocal, type ArmazenamentoLocal } from '../../aplicacao/armazenamentoLocal';
import type { Autenticacao } from '../../aplicacao/autenticacao';
import type { Relogio } from '../../aplicacao/portas';
import type {
  ContextoDoErro,
  ErroDoAppLido,
  LeitorDeErrosApp,
  RegistradorDeErros,
} from '../../aplicacao/registradorDeErros';
import { horaDoServidor, type UnidadeDeTrabalho } from '../../aplicacao/unidadeDeTrabalho';
import { dataDoInstante } from '../../dominio/datas';
import { comoErroApp, falha, sucesso } from '../../dominio/erros';
import { prepararErroDoApp, type ValorDeContexto } from '../../dominio/errosApp';
import type { Leitor } from '../leitura';
import { gravarEConfirmar, SCHEMA_VERSAO_GRAVADA } from '../repositorioBaseV2';

/** A chave antiga, sem conta, empresa e loja (AF-22): apagada quando o repositório é criado. */
export const CHAVE_ANTIGA_DOS_ENVIADOS = 'crodiloja_erros_enviados';
const LIMITE_CHAVES_LOCAIS = 100;

export interface DependenciasDeErrosApp {
  readonly colecao: string;
  readonly leitor: Leitor;
  readonly unidadeDeTrabalho: UnidadeDeTrabalho;
  readonly autenticacao: Autenticacao;
  readonly relogio: Relogio;
  readonly armazenamento: ArmazenamentoLocal;
  readonly appVersao: string;
}

/**
 * Os erros já enviados ficam numa chave com a conta, a empresa e a loja (F12-T07, AF-22; AGENTS §2.13). Um erro sem
 * loja (o login, o painel da plataforma) fica na chave da conta. A troca de conta apaga as duas (F4-T06).
 */
export function chaveDosEnviados(uid: string, empresaId: string | null, lojaId: string | null): string {
  return empresaId && lojaId
    ? chaveLocal('erros', { uid, empresaId, lojaId }, 'enviados')
    : chaveDaConta('erros', uid, 'enviados');
}

function lerEnviados(armazenamento: ArmazenamentoLocal, chave: string): string[] {
  const bruto = armazenamento.ler(chave);
  if (!bruto) return [];
  try {
    const salvo: unknown = JSON.parse(bruto);
    return Array.isArray(salvo) ? salvo.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function salvarEnviado(armazenamento: ArmazenamentoLocal, chave: string, id: string): void {
  const atual = lerEnviados(armazenamento, chave);
  if (atual.includes(id)) return;
  armazenamento.gravar(chave, JSON.stringify([...atual, id].slice(-LIMITE_CHAVES_LOCAIS)));
}

export function criarRepositorioDeErrosApp(deps: DependenciasDeErrosApp): RegistradorDeErros & LeitorDeErrosApp {
  const emMemoria = new Set<string>();
  // Sem a chave antiga, um erro já enviado pode ir de novo uma vez: o id determinístico o barra no servidor.
  deps.armazenamento.remover(CHAVE_ANTIGA_DOS_ENVIADOS);

  return {
    async registrar(erro: unknown, opcoes: ContextoDoErro = {}) {
      const conta = deps.autenticacao.contaAtual();
      if (!conta) return;
      const rota = opcoes.rota ?? (typeof window !== 'undefined' && window.location ? window.location.pathname : '/');
      const preparado = prepararErroDoApp({
        uid: conta.uid,
        agora: deps.relogio.agora(),
        appVersao: deps.appVersao,
        rota,
        erro,
        empresaId: opcoes.empresaId ?? null,
        lojaId: opcoes.lojaId ?? null,
        ...(opcoes.contexto ? { contexto: opcoes.contexto } : {}),
      });

      const chave = chaveDosEnviados(conta.uid, opcoes.empresaId ?? null, opcoes.lojaId ?? null);
      if (emMemoria.has(preparado.id) || lerEnviados(deps.armazenamento, chave).includes(preparado.id)) return;
      emMemoria.add(preparado.id);

      try {
        const res = await gravarEConfirmar(deps.unidadeDeTrabalho, (lote) => {
          lote.criar(
            { colecao: deps.colecao, id: preparado.id },
            {
              ...preparado.dados,
              uid: conta.uid,
              em: horaDoServidor(),
              schemaVersao: SCHEMA_VERSAO_GRAVADA,
            },
          );
        });
        if (res.ok || res.erro.codigo === 'documento.existente' || res.erro.codigo === 'acesso.negado') {
          salvarEnviado(deps.armazenamento, chave, preparado.id);
        }
      } catch (causa) {
        // O registro de erro nunca pode gerar um erro secundário que quebre o app; fica no console (F14-T05, AF-51).
        console.warn('ErrosApp: não foi possível registrar o erro.', causa);
      }
    },

    async listar(limite = 100) {
      try {
        const docs = await deps.leitor.consultarColecao(deps.colecao, [], { campo: 'em', direcao: 'desc' }, limite);
        const itens: ErroDoAppLido[] = docs.map((doc) => ({
          id: doc.id,
          uid: String(doc.dados['uid'] ?? ''),
          em: dataDoInstante(doc.dados['em']),
          empresaId: typeof doc.dados['empresaId'] === 'string' ? doc.dados['empresaId'] : null,
          lojaId: typeof doc.dados['lojaId'] === 'string' ? doc.dados['lojaId'] : null,
          appVersao: String(doc.dados['appVersao'] ?? ''),
          rota: String(doc.dados['rota'] ?? ''),
          mensagem: String(doc.dados['mensagem'] ?? ''),
          pilha: String(doc.dados['pilha'] ?? ''),
          contexto:
            typeof doc.dados['contexto'] === 'object' && doc.dados['contexto'] !== null
              ? (doc.dados['contexto'] as Readonly<Record<string, ValorDeContexto>>)
              : {},
        }));
        return sucesso(itens);
      } catch (causa) {
        // A falha volta com o motivo (F14-T05, AF-51): sem rede não é acesso negado.
        return falha(comoErroApp(causa));
      }
    },
  };
}
