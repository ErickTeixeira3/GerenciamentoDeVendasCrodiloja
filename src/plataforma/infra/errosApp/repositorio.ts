// Repositório de erros do app (F8-T08; D-78; plano §5.1 e §5.2): grava em `ErrosApp/{uid}-{AAAA-MM-DD}-{hash}`
// (somente criação, deduplicado no aparelho) e lista erros recentes para o diagnóstico do admin da plataforma.
import type { ArmazenamentoLocal } from '../../aplicacao/armazenamentoLocal';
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
import { erroApp, falha, sucesso } from '../../dominio/erros';
import { prepararErroDoApp, type ValorDeContexto } from '../../dominio/errosApp';
import type { Leitor } from '../leitura';
import { gravarEConfirmar, SCHEMA_VERSAO_GRAVADA } from '../repositorioBaseV2';

const CHAVE_ENVIADOS = 'crodiloja_erros_enviados';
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

function lerEnviados(armazenamento: ArmazenamentoLocal): string[] {
  const bruto = armazenamento.ler(CHAVE_ENVIADOS);
  if (!bruto) return [];
  try {
    const salvo: unknown = JSON.parse(bruto);
    return Array.isArray(salvo) ? salvo.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function salvarEnviado(armazenamento: ArmazenamentoLocal, id: string): void {
  const atual = lerEnviados(armazenamento);
  if (atual.includes(id)) return;
  armazenamento.gravar(CHAVE_ENVIADOS, JSON.stringify([...atual, id].slice(-LIMITE_CHAVES_LOCAIS)));
}

export function criarRepositorioDeErrosApp(deps: DependenciasDeErrosApp): RegistradorDeErros & LeitorDeErrosApp {
  const emMemoria = new Set<string>();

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

      if (emMemoria.has(preparado.id) || lerEnviados(deps.armazenamento).includes(preparado.id)) return;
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
          salvarEnviado(deps.armazenamento, preparado.id);
        }
      } catch {
        // O registro de erro nunca pode gerar um erro secundário que quebre o app.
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
        return falha(erroApp('acesso.negado', { causa }));
      }
    },
  };
}
