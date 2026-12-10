// Tipos comuns dos repositórios que ainda entregam às telas antigas o formato de hoje (F3-T03, até a F5-T08).
export type ObjetoDaTelaV1 = Record<string, unknown> & { readonly id: string };
export type AoMudarTelaV1 = (lista: ObjetoDaTelaV1[]) => void;
