// Armazenamento no aparelho atrás de uma porta (F3-T09; AGENTS.md §2.13; plano §4.7, "Dados no aparelho").
// Rascunhos, filtros e preferências ficam em chaves com a conta, a empresa e a loja:
// `{area}:{uid}:{empresaId}:{lojaId}:{nome}`, como `pdv:{uid}:crodiloja:principal:carrinho`. Assim, outra conta
// ou outra loja no mesmo aparelho nunca lê o que não é dela, e a troca de conta apaga só o que é da conta (F4-T06).
// As chaves antigas (`crodiloja_event_id`, `crodiloja_selected_deposit`, `crodiloja_theme`) continuam com as
// telas antigas; as telas novas passam a usar esta porta na F4-T01.
import type { ContextoDaSessao } from './portas';

export interface ArmazenamentoLocal {
  ler(chave: string): string | null;
  gravar(chave: string, valor: string): void;
  remover(chave: string): void;
  chaves(): readonly string[];
}

export interface ArmazenamentoDaSessao {
  /** O valor guardado, se passar na validação; senão `null` (dado corrompido ou de outra versão, M15). */
  lerJson<T>(area: string, nome: string, validar: (valor: unknown) => valor is T): T | null;
  gravarJson(area: string, nome: string, valor: unknown): void;
  remover(area: string, nome: string): void;
}

const SEPARADOR = ':';

function conferirParte(parte: string, oQue: string): string {
  if (!parte || parte.includes(SEPARADOR)) throw new Error(`Parte inválida na chave local (${oQue}): "${parte}"`);
  return parte;
}

export function chaveLocal(area: string, escopo: ContextoDaSessao, nome: string): string {
  return [
    conferirParte(area, 'área'),
    conferirParte(escopo.uid, 'conta'),
    conferirParte(escopo.empresaId, 'empresa'),
    conferirParte(escopo.lojaId, 'loja'),
    conferirParte(nome, 'nome'),
  ].join(SEPARADOR);
}

/** Chave de um dado da conta que não é de uma loja (F4-T06.a): a última loja escolhida. Apagada com a conta. */
export function chaveDaConta(area: string, uid: string, nome: string): string {
  return [conferirParte(area, 'área'), conferirParte(uid, 'conta'), conferirParte(nome, 'nome')].join(SEPARADOR);
}

export function criarArmazenamentoDaSessao(base: ArmazenamentoLocal, escopo: ContextoDaSessao): ArmazenamentoDaSessao {
  return {
    lerJson<T>(area: string, nome: string, validar: (valor: unknown) => valor is T): T | null {
      const texto = base.ler(chaveLocal(area, escopo, nome));
      if (texto === null) return null;
      try {
        const valor: unknown = JSON.parse(texto);
        return validar(valor) ? valor : null;
      } catch {
        return null;
      }
    },
    gravarJson: (area, nome, valor) => base.gravar(chaveLocal(area, escopo, nome), JSON.stringify(valor)),
    remover: (area, nome) => base.remover(chaveLocal(area, escopo, nome)),
  };
}

/**
 * Passa uma chave antiga do aparelho (sem conta, empresa e loja, como `crodiloja_event_id`) para a chave da sessão,
 * uma vez só (F4-T01.b): só se a nova ainda não existir; a antiga é apagada, para outra conta não herdá-la depois.
 * O valor antigo é texto puro e vai como JSON. Devolve se passou.
 */
export function migrarChaveAntiga(
  base: ArmazenamentoLocal,
  antiga: string,
  escopo: ContextoDaSessao,
  destino: { readonly area: string; readonly nome: string },
): boolean {
  const valor = base.ler(antiga);
  if (valor === null) return false;
  base.remover(antiga);
  const nova = chaveLocal(destino.area, escopo, destino.nome);
  if (base.ler(nova) !== null) return false;
  base.gravar(nova, JSON.stringify(valor));
  return true;
}

/** Apaga as chaves de uma conta (troca de conta no aparelho, F4-T06). Devolve quantas apagou. */
export function apagarDadosDaConta(base: ArmazenamentoLocal, uid: string): number {
  const daConta = base.chaves().filter((chave) => chave.split(SEPARADOR)[1] === uid);
  for (const chave of daConta) base.remover(chave);
  return daConta.length;
}
