// Datas (F2-T02; plano §5.1). O "agora" sempre entra por parâmetro: o domínio não lê o relógio.

/** Instante gravado (Timestamp do Firestore, `{ seconds }`, texto ou número) → `Date`, ou `null` se inválido. */
export function dataDoInstante(valor: unknown): Date | null {
  if (!valor) return null;
  if (typeof valor === 'object') {
    const v = valor as { toDate?: () => Date; seconds?: number };
    if (typeof v.toDate === 'function') return v.toDate();
    if (v.seconds) return new Date(v.seconds * 1000);
  }
  const d = new Date(valor as string | number);
  return Number.isNaN(d.getTime()) ? null : d;
}

const doisDigitos = (n: number) => String(n).padStart(2, '0');

/** `AAAA-MM-DD` no horário local do aparelho. */
export function dataIsoLocal(data: Date): string {
  return `${data.getFullYear()}-${doisDigitos(data.getMonth() + 1)}-${doisDigitos(data.getDate())}`;
}

/** Período padrão dos filtros: de `dias` atrás até hoje, em `AAAA-MM-DD` local (VENHIS-02: 90 dias). */
export function periodoAteHoje(agora: Date, dias: number): { inicio: string; fim: string } {
  const inicio = new Date(agora);
  inicio.setDate(inicio.getDate() - dias);
  return { inicio: dataIsoLocal(inicio), fim: dataIsoLocal(agora) };
}

/** Início e fim (inclusivos) de um dia `AAAA-MM-DD` no horário local. */
export function limitesDoDiaLocal(dia: string): { inicio: Date; fim: Date } {
  return { inicio: new Date(`${dia}T00:00:00`), fim: new Date(`${dia}T23:59:59.999`) };
}

/** Subtrai meses como o `setMonth` (31/03 − 1 mês → 03/03, porque fevereiro não tem dia 31). */
export function subtrairMeses(agora: Date, meses: number): Date {
  const d = new Date(agora);
  d.setMonth(d.getMonth() - meses);
  return d;
}

/** "Hoje, HH:MM" ou "dd/mm/aaaa às HH:MM" (VENHIS-09); sem data, "Hoje". A hora usa o idioma do aparelho, como hoje. */
export function formatarMomentoDaVenda(data: Date | null, agora: Date): string {
  if (!data) return 'Hoje';
  const hora = data.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (data.toDateString() === agora.toDateString()) return `Hoje, ${hora}`;
  const dia = data.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  return `${dia} às ${hora}`;
}

const formatadoresDeDia = new Map<string, Intl.DateTimeFormat>();

/** Dia de calendário `AAAA-MM-DD` de um instante num fuso (chave do resumo diário no fuso da loja, D-67, D-68). */
export function diaNoFuso(instante: Date, fusoHorario: string): string {
  let f = formatadoresDeDia.get(fusoHorario);
  if (!f) {
    f = new Intl.DateTimeFormat('en-CA', { timeZone: fusoHorario, year: 'numeric', month: '2-digit', day: '2-digit' });
    formatadoresDeDia.set(fusoHorario, f);
  }
  return f.format(instante);
}

/** Mês `AAAA-MM` de um instante num fuso (chave de `Uso/{AAAA-MM}`, D-59). */
export function mesNoFuso(instante: Date, fusoHorario: string): string {
  return diaNoFuso(instante, fusoHorario).slice(0, 7);
}

/** Tolerância máxima para diferença entre o relógio do aparelho e o servidor (F9-T05). */
export const LIMITE_DESVIO_RELOGIO_MS = 5 * 60 * 1000;

/** Diferença absoluta em ms entre a hora do aparelho e a hora do servidor. */
export function desvioDeRelogioMs(horaLocal: Date, horaServidor: Date): number {
  return Math.abs(horaLocal.getTime() - horaServidor.getTime());
}

/** Indica se o relógio do aparelho diverge do servidor acima do limite tolerado (F9-T05). */
export function relogioDesajustado(
  horaLocal: Date,
  horaServidor: Date | null,
  limiteMs = LIMITE_DESVIO_RELOGIO_MS,
): boolean {
  return horaServidor !== null && desvioDeRelogioMs(horaLocal, horaServidor) > limiteMs;
}
