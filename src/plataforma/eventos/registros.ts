// Registros dos eventos de domínio (F3-T10; D-63, D-69, D-73; plano §4.8):
// - `plataforma.eventos`: as definições (tipo e versão), que cada módulo traz e o app registra;
// - `plataforma.eventos.assinantes`: reações a eventos. No app, só efeito local e repetível, sem gravar nada (o que
//   grava entra como contribuidor do lote); no servidor, no Blaze. Nenhum é obrigatório; o registro nasce vazio.
import type { EventoDeDominio, IdentidadeDoEvento } from '../dominio/eventos';
import { conferirContrato, criarRegistro, type Registro } from '../registros/registro';

const TIPO_DE_EVENTO = /^[A-Z][A-Za-z]+$/;

export const chaveDoEvento = (tipo: string, versao: number) => `${tipo}@${versao}`;

/** Registro das definições, pela chave `Tipo@versao`. Uma definição com tipo, versão ou dono inválido é erro. */
export function criarRegistroDeEventos(definicoes: readonly IdentidadeDoEvento[]): Registro<IdentidadeDoEvento> {
  const registro = criarRegistro<IdentidadeDoEvento>('plataforma.eventos');
  for (const d of definicoes) registro.registrar(chaveDoEvento(d.tipo, d.versao), d);
  const violacoes = conferirContrato(registro, [
    (_c, d) => (TIPO_DE_EVENTO.test(d.tipo) ? null : 'o tipo é em PascalCase, sem espaços'),
    (_c, d) => (Number.isInteger(d.versao) && d.versao >= 1 ? null : 'a versão é um inteiro a partir de 1'),
    (_c, d) => (d.dono ? null : 'falta o módulo dono'),
  ]);
  if (violacoes.length > 0) throw new Error(`Registro plataforma.eventos: ${violacoes.join('; ')}`);
  return registro;
}

export interface AssinanteDeEvento {
  /** Os tipos de evento que interessam (`VendaRegistrada`…). */
  readonly tipos: readonly string[];
  reagir(evento: EventoDeDominio): void;
}

export const criarRegistroDeAssinantes = (): Registro<AssinanteDeEvento> =>
  criarRegistro<AssinanteDeEvento>('plataforma.eventos.assinantes');

/** Assinantes que esperam um tipo que nenhuma definição registrada tem (`chave: tipo`). */
export function assinantesSemEvento(
  assinantes: Registro<AssinanteDeEvento>,
  eventos: Registro<IdentidadeDoEvento>,
): string[] {
  const tipos = new Set(eventos.entradas().map(([, d]) => d.tipo));
  return assinantes
    .entradas()
    .flatMap(([chave, a]) => a.tipos.filter((t) => !tipos.has(t)).map((t) => `${chave}: ${t}`));
}

/**
 * Entrega os eventos aos assinantes, depois da gravação no aparelho. A falha de um assinante não desfaz a operação
 * nem impede os outros: vai para `aoFalhar`.
 */
export function publicarEventos(
  assinantes: Registro<AssinanteDeEvento>,
  eventos: readonly EventoDeDominio[],
  aoFalhar: (erro: unknown, assinante: string, evento: EventoDeDominio) => void,
): void {
  for (const evento of eventos) {
    for (const [chave, assinante] of assinantes.entradas()) {
      if (!assinante.tipos.includes(evento.tipo)) continue;
      try {
        assinante.reagir(evento);
      } catch (erro) {
        aoFalhar(erro, chave, evento);
      }
    }
  }
}
