// Suíte de contrato das portas da plataforma (F15-T01; AF-35, DoD-15): os mesmos casos rodam no adaptador em memória
// (`tests/unidade/contratoEmMemoria.test.ts`) e no do Firestore (`tests/integracao/contrato.test.ts`, no emulador). Vale
// para as portas que têm os dois adaptadores (`FonteDeDados`, `UnidadeDeTrabalho`, `Leitor`, `LeituraDasParticipacoesV2`)
// e para as portas-base montadas sobre elas. As demais portas têm uma implementação só, testada nos próprios testes.
//
// O contrato é o que o Firestore faz: onde a memória diferia, quem mudou foi ela. Diferenças que ficam, de propósito:
// - `criar` sobre um documento que existe: a memória recusa, como as regras; no Firestore, quem recusa são as regras
//   (`tests/rules/`), e aqui o emulador as ignora (a conta é o dono do banco);
// - a memória recusa o lote já no `enviar()`; o Firestore, na resposta do servidor. O contrato olha o resultado final;
// - sem rede, a transação e as leituras do servidor falham: no SDK isso não vem do `disableNetwork`, então fica em
//   `casosDeUso.test.ts`, `limites.test.ts` e `falhasDeLeitura.test.ts`, no emulador.
import type { Dados, EnvioDoLote, Lote } from '@plataforma/aplicacao/unidadeDeTrabalho';
import type { Result } from '@plataforma/dominio/erros';
import type { FonteDeDados } from '@plataforma/infra/fonteDeDados';
import { criarRegistroDeColecoes, declararColecao } from '@plataforma/registros/colecoes';

export interface AmbienteDoContrato {
  readonly fonte: FonteDeDados;
  /** Grava um documento direto no banco, fora do adaptador. */
  semear(caminho: string, dados: Dados): Promise<void>;
  /** O documento como está no banco (no servidor), com as datas em `Date`; `null` se não existe. */
  ler(caminho: string): Promise<Dados | null>;
  semRede(): Promise<void>;
  comRede(): Promise<void>;
}

/** Cada caso recebe um banco vazio e um aparelho novo. */
export type CriarAmbiente = () => Promise<AmbienteDoContrato>;

export const COLECOES_DO_CONTRATO = criarRegistroDeColecoes([
  declararColecao('global', 'Empresas', { dono: 'plataforma' }),
  declararColecao('global', 'Planos', { dono: 'plataforma' }),
  declararColecao('empresa', 'Membros', { dono: 'plataforma' }),
  declararColecao('empresa', 'Auditoria', { dono: 'plataforma' }),
  declararColecao('empresa', 'Uso', { dono: 'plataforma', documento: 'atual' }),
  declararColecao('empresa', 'Uso', { dono: 'plataforma' }),
  declararColecao('empresa', 'Produtos', { dono: 'catalogo' }),
  declararColecao('loja', 'Vendas', { dono: 'vendas' }),
  declararColecao('loja', 'Configuracoes', { dono: 'estoque', documento: 'estoque' }),
]);

export const CONTEXTO = { empresaId: 'emp1', lojaId: 'loja1' };
export const DA_EMPRESA = 'Empresas/emp1';
export const DA_LOJA = `${DA_EMPRESA}/Lojas/loja1`;
export const PRODUTOS = 'empresa/Produtos';
export const VENDAS = 'loja/Vendas';
export const produto = (id: string) => ({ colecao: PRODUTOS, id });
export const venda = (id: string) => ({ colecao: VENDAS, id });

/** Envia o lote e espera o fim: a recusa vem do aparelho ou do servidor. */
export async function enviarTudo(lote: Lote): Promise<Result<void>> {
  const envio: Result<EnvioDoLote> = lote.enviar();
  return envio.ok ? envio.valor.noServidor : envio;
}

/** Troca as datas do SDK (`Timestamp`) por `Date`, em qualquer profundidade. */
export function comDatas(valor: unknown): unknown {
  if (Array.isArray(valor)) return valor.map(comDatas);
  if (typeof valor !== 'object' || valor === null || valor instanceof Date) return valor;
  if ('toDate' in valor && typeof valor.toDate === 'function') return (valor as { toDate(): Date }).toDate();
  return Object.fromEntries(Object.entries(valor).map(([campo, v]) => [campo, comDatas(v)]));
}

export const idsDe = (documentos: readonly { readonly id: string }[] | undefined) => documentos?.map((d) => d.id);

/** Liga um listener e guarda os avisos: `ultimo()` é o mais recente. */
export function acompanhar<T>(ouvir: (aoMudar: (valor: T) => void, aoFalhar: (erro: unknown) => void) => () => void) {
  const avisos: T[] = [];
  const falhas: unknown[] = [];
  const parar = ouvir(
    (valor) => avisos.push(valor),
    (erro) => falhas.push(erro),
  );
  return { avisos, falhas, parar, ultimo: () => avisos.at(-1) };
}
